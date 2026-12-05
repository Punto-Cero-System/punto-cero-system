import type {
  CapabilityResolution,
  RuntimeRequest,
  RuntimeUniversalAdapter,
} from 'punto-cero-universal-adapter'

export class CapabilityClient<
  TWorkspaceContext,
  TSystemContext extends Record<'identity' | 'organization' | 'workspace' | 'license', unknown>,
  TCapabilityContext = unknown,
> {
  constructor(
    private readonly adapter: RuntimeUniversalAdapter<TWorkspaceContext, TSystemContext, TCapabilityContext>,
  ) {}

  async resolveCapability(
    request: RuntimeRequest<{ capabilityId: string }>,
  ): Promise<CapabilityResolution | undefined> {
    const response = await this.adapter.getCapabilityContext({
      ...request,
      payload: { capabilityIds: [request.payload.capabilityId] },
    })
    return response?.[0]
  }

  listCapabilities(
    request: RuntimeRequest<{ capabilityIds: string[] }>,
  ): Promise<CapabilityResolution[] | undefined> {
    return this.adapter.getCapabilityContext(request)
  }
}
