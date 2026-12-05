import type {
  CapabilityResolution,
  ContextEnvelope,
  ConsumerResolution,
  LicenseResolution,
  RuntimeRequest,
  RuntimeResponse,
  WorkspaceResolution,
} from 'punto-cero-runtime-contracts'
import { RuntimeServiceAdapter } from '../adapters/RuntimeServiceAdapter'

type SystemContextShape = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
}

export class RuntimeBridge<
  TWorkspaceContext,
  TSystemContext extends SystemContextShape,
  TCapabilityContext = unknown,
> {
  constructor(
    private readonly services: RuntimeServiceAdapter<TWorkspaceContext, TSystemContext, TCapabilityContext>,
  ) {}

  resolveConsumerContext(
    request: RuntimeRequest<{ consumerId: string }>,
  ): Promise<RuntimeResponse<{
    resolution: ConsumerResolution
    context: ContextEnvelope<TSystemContext, TCapabilityContext>
  } | null>> {
    return this.execute(async () => {
      const data = await this.services.resolveConsumerContext(request.payload.consumerId)
      return { data, success: data.resolution.resolved }
    })
  }

  resolveWorkspaceContext(
    request: RuntimeRequest<{ workspaceId: string }>,
  ): Promise<RuntimeResponse<{
    resolution: WorkspaceResolution
    workspaceContext: TWorkspaceContext | undefined
  } | null>> {
    return this.execute(async () => {
      const data = await this.services.resolveWorkspaceContext(request.payload.workspaceId)
      return { data, success: data.resolution.resolved }
    })
  }

  resolveCapabilities(
    request: RuntimeRequest<{ capabilityIds: string[] }>,
  ): Promise<RuntimeResponse<CapabilityResolution[] | null>> {
    return this.execute(async () => {
      const data = await this.services.resolveCapabilities(request.payload.capabilityIds)
      return { data, success: data.every((capability) => capability.enabled) }
    })
  }

  resolveLicenseContext(
    request: RuntimeRequest<{ licenseId: string }>,
  ): Promise<RuntimeResponse<LicenseResolution | null>> {
    return this.execute(async () => {
      const data = await this.services.resolveLicenseContext(request.payload.licenseId)
      return { data: data ?? null, success: data?.active ?? false }
    })
  }

  private async execute<TData>(
    operation: () => Promise<{ data: TData; success: boolean }>,
  ): Promise<RuntimeResponse<TData | null>> {
    const timestamp = new Date().toISOString()

    try {
      const result = await operation()
      return { success: result.success, data: result.data, timestamp }
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : 'Runtime service request failed',
        timestamp,
      }
    }
  }
}
