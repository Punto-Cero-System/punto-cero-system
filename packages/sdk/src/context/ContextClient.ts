import type { RuntimeRequest, RuntimeUniversalAdapter } from 'punto-cero-universal-adapter'

export class ContextClient<
  TWorkspaceContext,
  TSystemContext extends Record<'identity' | 'organization' | 'workspace' | 'license', unknown>,
  TCapabilityContext = unknown,
> {
  constructor(
    private readonly adapter: RuntimeUniversalAdapter<TWorkspaceContext, TSystemContext, TCapabilityContext>,
  ) {}

  getSystemContext(
    request: RuntimeRequest<{ consumerId: string }>,
  ): Promise<TSystemContext | undefined> {
    return this.adapter.getSystemContext(request)
  }
}
