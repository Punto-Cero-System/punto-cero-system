import type { RuntimeRequest, RuntimeUniversalAdapter } from 'punto-cero-universal-adapter'

export class WorkspaceClient<
  TWorkspaceContext,
  TSystemContext extends Record<'identity' | 'organization' | 'workspace' | 'license', unknown>,
  TCapabilityContext = unknown,
> {
  constructor(
    private readonly adapter: RuntimeUniversalAdapter<TWorkspaceContext, TSystemContext, TCapabilityContext>,
  ) {}

  resolveWorkspace(
    request: RuntimeRequest<{ workspaceId: string }>,
  ): Promise<TWorkspaceContext | undefined> {
    return this.adapter.getWorkspaceContext(request)
  }

  getWorkspaceContext(
    request: RuntimeRequest<{ workspaceId: string }>,
  ): Promise<TWorkspaceContext | undefined> {
    return this.adapter.getWorkspaceContext(request)
  }
}
