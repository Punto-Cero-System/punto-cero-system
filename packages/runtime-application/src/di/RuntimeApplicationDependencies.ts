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
import type {
  AuthorityAdapterBindings,
  ExecutionRequestWire,
  ExecutionResultWire,
} from 'punto-cero-runtime-infrastructure'

type SystemContextShape = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
}

export interface RuntimeApplicationDependencies<
  TWorkspaceContext,
  TSystemContext extends SystemContextShape,
  TCapabilityContext = unknown,
> {
  adapters: AuthorityAdapterBindings<
    TWorkspaceContext,
    TSystemContext,
    TCapabilityContext
  >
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
