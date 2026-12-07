import type {
  ConsumerIntegrationMetadata,
  ContextEnvelope,
  VerifiedConsumerPrincipal,
} from 'punto-cero-runtime-contracts'
import type { RuntimeApplicationOperation } from '../di/RuntimeApplicationDependencies'
import type { AuthorityExecutionContext } from '../orchestration/AuthorityExecutionContext'

export interface RuntimeContextInput {
  identityId?: string
  tenantId?: string
  workspaceId?: string
  licenseId?: string
  requestedCapabilityIds?: readonly string[]
  metadata?: Readonly<Record<string, unknown>>
}

export type RuntimeInitialContext = RuntimeContextInput

export interface RuntimeContextAdmissionRequest {
  requestId: string
  consumerId: string
  verifiedPrincipal?: VerifiedConsumerPrincipal
  principalReference?: string
  identityReference?: string
  contextReference?: string
  integrationMetadata?: ConsumerIntegrationMetadata
  authorityExecutionContext?: AuthorityExecutionContext
  initialContext: RuntimeContextInput
  operation?: RuntimeApplicationOperation
}

export type RuntimeContextResolutionTarget =
  | 'consumer'
  | 'identity'
  | 'tenant'
  | 'workspace'
  | 'license'
  | 'capability'

export type RuntimeContextResolutionOutcome =
  | 'resolved'
  | 'not-found'
  | 'unavailable'

export interface RuntimeContextResolution {
  target: RuntimeContextResolutionTarget
  referenceId: string
  outcome: RuntimeContextResolutionOutcome
  reason?: string
}

type RuntimeSystemContext = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
}

export type RuntimeContextAdmissionResult<
  TSystemContext extends RuntimeSystemContext,
  TCapabilityContext = unknown,
> =
  | {
      status: 'admitted'
      contextEnvelope: ContextEnvelope<TSystemContext, TCapabilityContext>
      resolutions: readonly RuntimeContextResolution[]
    }
  | {
      status: 'rejected' | 'unavailable'
      reason: string
      resolutions: readonly RuntimeContextResolution[]
    }

export interface RuntimeContextAdmissionPort<
  TSystemContext extends RuntimeSystemContext,
  TCapabilityContext = unknown,
> {
  admitContext(
    request: RuntimeContextAdmissionRequest,
  ): Promise<RuntimeContextAdmissionResult<TSystemContext, TCapabilityContext>>
}
