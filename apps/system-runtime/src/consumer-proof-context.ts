import { AsyncLocalStorage } from 'node:async_hooks'
import {
  ConsumerTrustValidationError,
  type ConsumerTrustValidationPort,
  type ConsumerTrustValidationRequest,
} from 'punto-cero-runtime-application'
type VerifiedConsumerPrincipal = Awaited<ReturnType<ConsumerTrustValidationPort['validate']>>
import type { ConsumerProofAuthority, ConsumerProofInput } from './consumer-proof'

interface Binding {
  active: boolean
  readonly requestId: string
  readonly credentialReference: string
  readonly principal: VerifiedConsumerPrincipal
  readonly expiresAt: number
}
const proofContext = new AsyncLocalStorage<Binding>()

function current(request: ConsumerTrustValidationRequest): VerifiedConsumerPrincipal | undefined {
  const binding = proofContext.getStore()
  if (!binding?.active || Date.now() >= binding.expiresAt || request.requestId !== binding.requestId ||
      request.credentialReference !== binding.credentialReference) return undefined
  return { ...binding.principal, scopes: [...binding.principal.scopes],
    capabilities: [...binding.principal.capabilities] }
}

export class RequestConsumerTrustAuthority {
  async validate(request: ConsumerTrustValidationRequest) {
    const resolution = current(request)
    return resolution ? { status: 'resolved' as const, resolution } :
      { status: 'unavailable' as const, reason: 'authority-unavailable' as const }
  }
}

export class RequestConsumerTrustValidator implements ConsumerTrustValidationPort {
  async validate(request: ConsumerTrustValidationRequest): Promise<VerifiedConsumerPrincipal> {
    const principal = current(request)
    if (!principal) throw new ConsumerTrustValidationError('unavailable', 'Consumer proof is unavailable')
    return principal
  }
}

/** A successful proof receipt is available only during this request's
 * existing authority pipeline; no admission or policy gate is granted. */
export async function withVerifiedConsumerProof<T>(
  authority: ConsumerProofAuthority, input: ConsumerProofInput, run: () => Promise<T>,
): Promise<{ status: 'verified'; value: T } | { status: 'rejected' | 'unavailable' }> {
  input = Object.freeze({ ...input })
  const result = await authority.verify(input)
  if (result.status !== 'verified') return { status: result.status }
  const binding: Binding = {
    active: true, requestId: input.requestId, credentialReference: input.credentialReference,
    principal: result.principal, expiresAt: result.expiresAt,
  }
  try {
    return { status: 'verified', value: await proofContext.run(binding, run) }
  } finally { binding.active = false }
}
