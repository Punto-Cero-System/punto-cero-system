import type {
  RuntimeApplicationAuthorities,
} from '../di/RuntimeApplicationDependencies'
import type { ConsumerTrustValidationPort } from '../ports/ConsumerTrustValidationPort'
import type { RuntimeEvidenceDependencies } from '../ports/RuntimeEvidenceAdapterPort'
import type {
  AuthorityExecutionContext,
  AuthorityExecutionStepPort,
} from './AuthorityExecutionContext'
import { createAuthorityExecutionContext } from './AuthorityExecutionContext'
import { createAuthorityExecutionAdapters } from './AuthorityExecutionAdapters'
import { RuntimeEvidenceVerificationService } from './RuntimeEvidenceVerificationService'
import { persistEvidenceReference } from './RuntimePersistenceEvidence'
import type { EvidenceVerificationRequest } from '../ports/RuntimeEvidenceVerificationPort'
import type {
  AuthorityOrchestrationRequest,
  AuthorityOrchestrationResult,
  AuthorityOrchestratorPort,
  AuthorityPipelineResolution,
} from '../ports/AuthorityOrchestratorPort'

type ResolvedResult = Extract<AuthorityOrchestrationResult, { status: 'resolved' }>
const verifiedResults = new WeakMap<ResolvedResult, {
  request: AuthorityExecutionContext
  context: AuthorityExecutionContext
  resolution: AuthorityPipelineResolution
}>()

export function consumeVerifiedAuthorityResult(
  result: ResolvedResult,
  request: AuthorityExecutionContext,
): boolean {
  const receipt = verifiedResults.get(result)
  verifiedResults.delete(result)
  return receipt !== undefined
    && receipt.request === request
    && receipt.context === result.context
    && receipt.resolution === result.resolution
}

function isAuthorityExecutionContext(
  value: AuthorityOrchestrationRequest | AuthorityExecutionContext,
): value is AuthorityExecutionContext {
  return 'runtimeRequest' in value
}

function createPipelineResolution(
  context: AuthorityExecutionContext,
): AuthorityPipelineResolution | undefined {
  const {
    consumerPrincipal,
    sessionValidation,
    globalIdentityResolution,
    licenseResolution,
    capabilityResolutions,
    workspaceLaunchResolution,
  } = context

  if (
    consumerPrincipal === undefined
    || sessionValidation?.valid !== true
    || globalIdentityResolution?.resolved !== true
    || licenseResolution?.active !== true
    || capabilityResolutions === undefined
    || capabilityResolutions.some(({ enabled }) => !enabled)
    || workspaceLaunchResolution?.resolved !== true
  ) {
    return undefined
  }

  return {
    consumerPrincipal,
    session: sessionValidation,
    identity: globalIdentityResolution,
    license: licenseResolution,
    capabilities: [...capabilityResolutions],
    workspaceLaunch: workspaceLaunchResolution,
  }
}

export class AuthorityOrchestrator implements AuthorityOrchestratorPort {
  private readonly stages: readonly AuthorityExecutionStepPort[]

  constructor(
    authorities: RuntimeApplicationAuthorities,
    legacyTrustValidation?: ConsumerTrustValidationPort,
    private readonly evidence?: RuntimeEvidenceDependencies,
  ) {
    this.stages = createAuthorityExecutionAdapters(
      authorities,
      legacyTrustValidation,
    )
  }

  async execute(
    input: AuthorityOrchestrationRequest | AuthorityExecutionContext,
  ): Promise<AuthorityOrchestrationResult> {
    let context = isAuthorityExecutionContext(input)
      ? input
      : createAuthorityExecutionContext(input)
    const requestContext = context

    if (this.evidence === undefined) {
      return {
        status: 'unavailable',
        authority: 'consumerTrust',
        reason: 'Core evidence provider is not configured',
        context,
      }
    }

    let result
    try {
      result = await this.evidence.provider.getEvidence({ requestId: context.requestId })
    } catch {
      return {
        status: 'unavailable',
        authority: 'consumerTrust',
        reason: 'Core evidence provider failed',
        context,
      }
    }
    if (result === null || typeof result !== 'object' || result.status !== 'available') {
      return {
        status: 'unavailable',
        authority: 'consumerTrust',
        reason: 'Core evidence is unavailable',
        context,
      }
    }

    let evidence
    try {
      evidence = this.evidence.adapter.adapt(result)
    } catch {
      return {
        status: 'unavailable',
        authority: 'consumerTrust',
        reason: 'Core evidence adapter failed',
        context,
      }
    }
    if (
      evidence === null
      || typeof evidence !== 'object'
      || evidence.status !== 'available'
      || typeof evidence.inputs !== 'object'
      || evidence.inputs === null
      || Array.isArray(evidence.inputs)
    ) {
      return {
        status: 'unavailable',
        authority: 'consumerTrust',
        reason: 'Core evidence is unavailable',
        context,
      }
    }

    for (const stage of this.stages) {
      const result = await stage.execute(context, evidence.inputs)
      if (result.status !== 'resolved') {
        return result
      }

      context = result.context
    }

    const resolution = createPipelineResolution(context)
    if (resolution === undefined) {
      return {
        status: 'unavailable',
        authority: 'workspace',
        reason: 'Authority pipeline did not produce a complete context',
        context,
      }
    }

    const verifier = new RuntimeEvidenceVerificationService(this.evidence.verifier)
    const inputs: EvidenceVerificationRequest[] = [
      { requestId: context.requestId, domain: 'session', reference: context.sessionReference, evidence: evidence.inputs.session?.evidence, resolution },
      { requestId: context.requestId, domain: 'identity', reference: context.identityReference ?? (resolution.session.valid ? resolution.session.principalReference : ''), evidence: evidence.inputs.identity?.evidence, resolution },
      { requestId: context.requestId, domain: 'license', reference: context.licenseReference ?? '', evidence: evidence.inputs.license?.evidence, resolution },
      ...context.capabilityReferences.map((reference) => ({
        requestId: context.requestId,
        domain: 'capability' as const,
        reference,
        evidence: evidence.inputs.capability?.evidence,
        resolution,
      })),
      { requestId: context.requestId, domain: 'workspace', reference: context.workspaceReference ?? '', evidence: evidence.inputs.workspace?.evidence, resolution },
    ]
    for (const input of inputs) {
      const verified = await verifier.verify(input)
      if (verified.status !== 'verified') {
        return {
          status: verified.status,
          authority: input.domain,
          reason: verified.reason,
          context,
        }
      }
      await persistEvidenceReference(requestContext, verified)
    }

    const resolved: ResolvedResult = { status: 'resolved', resolution, context }
    verifiedResults.set(resolved, { request: requestContext, resolution, context })
    return resolved
  }
}
