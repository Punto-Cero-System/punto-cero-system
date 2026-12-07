import type {
  AuthorizationRequest,
  AuthorizationDecision,
  CapabilityResolution,
  ContextEnvelope,
  ConsumerResolution,
  LicenseResolution,
  RuntimeRequest,
  RuntimeResponse,
  WorkspaceProvisioningRequest,
  WorkspaceProvisioningResolution,
  WorkspaceResolution,
} from 'punto-cero-runtime-contracts'
import type { RuntimeServiceBindings } from 'punto-cero-runtime-bridge'
import type { AuthorizationService } from 'punto-cero-runtime-services'
import type { CapabilityAuthorityPort } from '../ports/CapabilityAuthorityPort'
import type { CoreExecutionPort, ExecutionRequestWire, ExecutionResultWire } from '../ports/CoreExecutionPort'
import type { ConsumerTrustAuthorityPort } from '../ports/ConsumerTrustAuthorityPort'
import type { ConsumerTrustRepository } from '../trust/ConsumerTrustRepository'
import type { IdentityAuthorityPort } from '../ports/IdentityAuthorityPort'
import type { LicenseAuthorityPort } from '../ports/LicenseAuthorityPort'
import type { ProvisioningAuthorityPort } from '../ports/ProvisioningAuthorityPort'
import type { SessionAuthorityPort } from '../ports/SessionAuthorityPort'
import type { WorkspaceAuthorityPort } from '../ports/WorkspaceAuthorityPort'
import type { AuthorityOrchestratorPort } from '../ports/AuthorityOrchestratorPort'
import type { RuntimeEvidenceDependencies } from '../ports/RuntimeEvidenceAdapterPort'

type SystemContextShape = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
}

export interface RuntimeApplicationAuthorities {
  consumerTrust: ConsumerTrustAuthorityPort
  session: SessionAuthorityPort
  identity: IdentityAuthorityPort
  license: LicenseAuthorityPort
  capability: CapabilityAuthorityPort
  workspace: WorkspaceAuthorityPort
}

export interface RuntimeApplicationDependencies<
  TWorkspaceContext,
  TSystemContext extends SystemContextShape,
  TCapabilityContext = unknown,
> {
  adapters: RuntimeServiceBindings<
    TWorkspaceContext,
    TSystemContext,
    TCapabilityContext
  > & {
    provisioning: ProvisioningAuthorityPort
    authorization: AuthorizationService
    coreExecution?: CoreExecutionPort
  }
  authorities?: RuntimeApplicationAuthorities
  authorityOrchestrator?: AuthorityOrchestratorPort
  evidence?: RuntimeEvidenceDependencies
  consumerTrustRepository?: ConsumerTrustRepository
}

export type RuntimeApplicationOperation =
  | {
      kind: 'consumer-context'
      request: RuntimeRequest<{ consumerId: string }>
    }
  | {
      kind: 'workspace-context'
      request: RuntimeRequest<{ workspaceId: string }>
    }
  | {
      kind: 'capabilities'
      request: RuntimeRequest<{ capabilityIds: string[] }>
    }
  | {
      kind: 'license-context'
      request: RuntimeRequest<{ licenseId: string }>
    }
  | {
      kind: 'provisioning'
      request: RuntimeRequest<WorkspaceProvisioningRequest>
    }
  | {
      kind: 'authorization'
      request: RuntimeRequest<AuthorizationRequest>
    }
  | {
      kind: 'core-execution'
      request: RuntimeRequest<ExecutionRequestWire>
    }

export interface CoreExecutionOutcome {
  readonly kind: 'core-execution'
  readonly execution: ExecutionResultWire
}

export type RuntimeApplicationResult<
  TWorkspaceContext,
  TSystemContext extends SystemContextShape,
  TCapabilityContext = unknown,
> =
  | RuntimeResponse<{
      resolution: ConsumerResolution
      context: ContextEnvelope<TSystemContext, TCapabilityContext>
    } | null>
  | RuntimeResponse<{
      resolution: WorkspaceResolution
      workspaceContext: TWorkspaceContext | undefined
    } | null>
  | RuntimeResponse<CapabilityResolution[] | null>
  | RuntimeResponse<LicenseResolution | null>
  | RuntimeResponse<WorkspaceProvisioningResolution | null>
  | RuntimeResponse<AuthorizationDecision | null>
  | CoreExecutionOutcome
