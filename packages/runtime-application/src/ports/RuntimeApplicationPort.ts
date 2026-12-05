import type {
  CapabilityResolution,
  ConsumerResolution,
  ContextEnvelope,
  LicenseResolution,
  RuntimeRequest,
  RuntimeResponse,
  WorkspaceResolution,
} from 'punto-cero-runtime-contracts'

type RuntimeSystemContext = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
}

export interface RuntimeApplicationPort<
  TRequest,
  TResponse,
  TWorkspaceContext,
  TSystemContext extends RuntimeSystemContext,
  TCapabilityContext = unknown,
> {
  execute(request: TRequest): Promise<TResponse>

  resolveConsumerContext(
    request: RuntimeRequest<{ consumerId: string }>,
  ): Promise<RuntimeResponse<{
    resolution: ConsumerResolution
    context: ContextEnvelope<TSystemContext, TCapabilityContext>
  } | null>>

  resolveWorkspaceContext(
    request: RuntimeRequest<{ workspaceId: string }>,
  ): Promise<RuntimeResponse<{
    resolution: WorkspaceResolution
    workspaceContext: TWorkspaceContext | undefined
  } | null>>

  resolveLicenseContext(
    request: RuntimeRequest<{ licenseId: string }>,
  ): Promise<RuntimeResponse<LicenseResolution | null>>

  resolveCapabilities(
    request: RuntimeRequest<{ capabilityIds: string[] }>,
  ): Promise<RuntimeResponse<CapabilityResolution[] | null>>
}
