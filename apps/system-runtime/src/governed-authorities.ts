import { AsyncLocalStorage } from 'node:async_hooks'
import type { RuntimeApplicationAuthorities } from 'punto-cero-runtime-application/dist/di/RuntimeApplicationDependencies'
import type { RuntimeEvidenceDependencies } from 'punto-cero-runtime-application/dist/ports/RuntimeEvidenceAdapterPort'
import { RuntimeEvidenceAdapter } from 'punto-cero-runtime-infrastructure'
import { RequestConsumerTrustAuthority } from './consumer-proof-context'
import type { CoreAdmissionReceipt } from './governed-core'

const scopes = new AsyncLocalStorage<{ receipt: CoreAdmissionReceipt, active: boolean }>()

export function currentAdmission() {
  const scope = scopes.getStore()
  if (!scope?.active || !(Date.parse(scope.receipt.expiresAt) > Date.now())) {
    throw new Error('Missing or expired Core admission')
  }
  return scope.receipt
}

export async function withinAdmission<T>(receipt: CoreAdmissionReceipt, run: () => Promise<T>) {
  const scope = { receipt, active: true }
  try { return await scopes.run(scope, run) }
  finally { scope.active = false }
}

function check(input: { requestId: string, evidence?: unknown }) {
  const r = currentAdmission()
  if (input.requestId !== r.requestId || input.evidence !== r) throw new Error('Unbound authority evidence')
  return r
}

function resolved<T>(resolution: T) { return { status: 'resolved' as const, resolution } }
const unavailable = { status: 'unavailable', reason: 'authority-unavailable' } as const
function session(r: CoreAdmissionReceipt) {
  return { valid: true, sessionReference: r.sessionReference, principalReference: r.principalReference,
    expiresAt: r.expiresAt } as const
}
function license(r: CoreAdmissionReceipt) {
  return { active: true, state: 'active', licenseId: r.licenseReference } as const
}

// The Core admission endpoint issues this single-use determination only after
// evaluating the exact signed operation. No incoming context supplies grants.
export const governedAuthorities: RuntimeApplicationAuthorities = {
  consumerTrust: new RequestConsumerTrustAuthority(),
  session: { async validate(input) {
    const r = check(input)
    return input.sessionReference === r.sessionReference ? resolved(session(r)) : unavailable
  }},
  identity: { async resolve(input) {
    const r = check(input)
    return input.consumerId === r.consumerId && input.consumerIdentityReference === r.principalReference
      ? resolved({ resolved: true as const, consumerId: r.consumerId,
        consumerIdentityReference: r.principalReference, globalIdentityReference: r.principalReference }) : unavailable
  }},
  license: { async resolve(input) {
    const r = check(input)
    return input.licenseId === r.licenseReference ? resolved(license(r)) : unavailable
  }},
  capability: { async resolve(input) {
    const r = check(input)
    return input.capabilityId === r.capabilityReference
      ? resolved({ enabled: true as const, capabilityId: r.capabilityReference }) : unavailable
  }},
  workspace: { async resolve(input) {
    const r = check(input)
    if (input.workspaceId !== r.workspaceReference || input.sessionReference !== r.sessionReference ||
        input.globalIdentityReference !== r.principalReference) return unavailable
    return resolved({ resolved: true, session: session(r), globalIdentityReference: r.principalReference,
      workspace: { resolved: true, workspaceId: r.workspaceReference }, license: license(r),
      capability: { enabled: true, capabilityId: r.capabilityReference },
      authorization: { decision: 'allowed', reason: r.policyReference } } as const)
  }},
}

export const governedEvidence: RuntimeEvidenceDependencies = {
  adapter: new RuntimeEvidenceAdapter(),
  provider: { async getEvidence({ requestId }) {
    const r = currentAdmission()
    return requestId === r.requestId ? { status: 'available', evidence: {
      sessionEvidence: r, identityEvidence: r, licenseEvidence: r, capabilityEvidence: r, workspaceEvidence: r,
    }} : unavailable
  }},
  verifier: { async verify(input) {
    const r = check(input)
    const expected = { session: r.sessionReference, identity: r.principalReference, license: r.licenseReference,
      capability: r.capabilityReference, workspace: r.workspaceReference }
    if (input.reference !== expected[input.domain]) throw new Error('Authority reference mismatch')
    return { status: 'verified', verified: true, reference: input.reference, providerId: 'core-admission-v1',
      evidenceId: r.admissionReference, issuedAt: r.issuedAt }
  }},
}
