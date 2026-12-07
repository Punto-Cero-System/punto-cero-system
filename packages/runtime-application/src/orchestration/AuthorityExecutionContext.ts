import type {
  CapabilityResolution,
  ConsumerIntegrationMetadata,
  GlobalIdentityResolution,
  LicenseResolution,
  SessionValidationResult,
  TrustedConsumerCredentialContext,
  VerifiedConsumerPrincipal,
  WorkspaceLaunchResolution,
  WorkspaceResolution,
} from 'punto-cero-runtime-contracts'
import type { RuntimeApplicationOperation } from '../di/RuntimeApplicationDependencies'
import type { RuntimeEvidenceInputs } from '../ports/RuntimeEvidenceAdapterPort'
import type {
  ConsumerInitialContext,
  ConsumerIntegrationRequest,
} from '../ports/ConsumerRuntimeEntryPort'

export type AuthorityName =
  | 'consumerTrust'
  | 'session'
  | 'identity'
  | 'license'
  | 'capability'
  | 'workspace'

export type AuthorityExecutionContextSource = Pick<
  ConsumerIntegrationRequest<RuntimeApplicationOperation, ConsumerInitialContext>,
  | 'requestId'
  | 'credentialReference'
  | 'principalReference'
  | 'initialContext'
  | 'operation'
> & Partial<Pick<
  ConsumerIntegrationRequest<RuntimeApplicationOperation, ConsumerInitialContext>,
  | 'consumerId'
  | 'identityReference'
  | 'contextReference'
  | 'integrationMetadata'
>>

export interface AuthorityExecutionContext {
  readonly requestId: string
  readonly credentialReference: string
  readonly principalReference: string
  /** Caller-provided lookup reference; it is not verified identity. */
  readonly consumerReference?: string
  readonly identityReference?: string
  readonly sessionReference: string
  readonly contextReference?: string
  readonly correlationReference?: string
  readonly integrationMetadata?: ConsumerIntegrationMetadata
  readonly runtimeRequest: RuntimeApplicationOperation
  readonly licenseReference?: string
  readonly capabilityReferences: readonly string[]
  readonly workspaceReference?: string
  readonly trustedCredentialContext?: TrustedConsumerCredentialContext
  readonly consumerPrincipal?: VerifiedConsumerPrincipal
  readonly sessionValidation?: SessionValidationResult
  readonly globalIdentityResolution?: GlobalIdentityResolution
  readonly licenseResolution?: LicenseResolution
  readonly capabilityResolutions?: readonly CapabilityResolution[]
  readonly workspaceResolution?: WorkspaceResolution
  readonly workspaceLaunchResolution?: WorkspaceLaunchResolution
}

export type AuthorityExecutionStepResult =
  | {
      status: 'resolved'
      context: AuthorityExecutionContext
    }
  | {
      status: 'unavailable'
      authority: AuthorityName
      reason: string
      context: AuthorityExecutionContext
    }
  | {
      status: 'rejected'
      authority: AuthorityName
      reason: string
      context: AuthorityExecutionContext
    }

export interface AuthorityExecutionStepPort {
  readonly authority: AuthorityName
  execute(
    context: AuthorityExecutionContext,
    evidence: RuntimeEvidenceInputs,
  ): Promise<AuthorityExecutionStepResult>
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function requestedLicenseReference(
  request: AuthorityExecutionContextSource,
): string | undefined {
  if (isNonEmptyString(request.initialContext.licenseId)) {
    return request.initialContext.licenseId
  }

  return request.operation.kind === 'license-context'
    ? request.operation.request.payload.licenseId
    : undefined
}

function requestedCapabilityReferences(
  request: AuthorityExecutionContextSource,
): readonly string[] {
  const contextCapabilities = request.initialContext.requestedCapabilityIds
  if (contextCapabilities !== undefined && contextCapabilities.length > 0) {
    return [...contextCapabilities]
  }

  switch (request.operation.kind) {
    case 'capabilities':
      return request.operation.request.payload.capabilityIds
    case 'authorization':
      return [request.operation.request.payload.capability]
    case 'core-execution': {
      const payload = request.operation.request.payload
      if (typeof payload === 'object' && payload !== null && 'capacidad' in payload) {
        return isNonEmptyString(payload.capacidad) ? [payload.capacidad] : []
      }
      return []
    }
    default:
      return []
  }
}

function requestedWorkspaceReference(
  request: AuthorityExecutionContextSource,
): string | undefined {
  if (isNonEmptyString(request.initialContext.workspaceId)) {
    return request.initialContext.workspaceId
  }

  return request.operation.kind === 'workspace-context'
    ? request.operation.request.payload.workspaceId
    : undefined
}

export function createAuthorityExecutionContext(
  request: AuthorityExecutionContextSource,
): AuthorityExecutionContext {
  const licenseReference = requestedLicenseReference(request)
  const workspaceReference = requestedWorkspaceReference(request)

  return {
    requestId: request.requestId,
    credentialReference: request.credentialReference,
    principalReference: request.principalReference,
    ...(request.consumerId === undefined
      ? {}
      : { consumerReference: request.consumerId }),
    ...(request.identityReference === undefined
      ? {}
      : { identityReference: request.identityReference }),
    sessionReference: request.principalReference,
    ...(request.contextReference === undefined
      ? {}
      : { contextReference: request.contextReference }),
    ...(request.integrationMetadata?.correlationReference === undefined
      ? {}
      : { correlationReference: request.integrationMetadata.correlationReference }),
    ...(request.integrationMetadata === undefined
      ? {}
      : { integrationMetadata: request.integrationMetadata }),
    runtimeRequest: request.operation,
    ...(licenseReference === undefined
      ? {}
      : { licenseReference }),
    capabilityReferences: requestedCapabilityReferences(request),
    ...(workspaceReference === undefined
      ? {}
      : { workspaceReference }),
  }
}
