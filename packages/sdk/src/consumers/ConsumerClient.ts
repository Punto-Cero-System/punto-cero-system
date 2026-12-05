import type { RuntimeRequest, RuntimeUniversalAdapter } from 'punto-cero-universal-adapter'

export class ConsumerClient<
  TWorkspaceContext,
  TSystemContext extends Record<'identity' | 'organization' | 'workspace' | 'license', unknown>,
  TCapabilityContext = unknown,
> {
  constructor(
    private readonly adapter: RuntimeUniversalAdapter<TWorkspaceContext, TSystemContext, TCapabilityContext>,
  ) {}

  resolveConsumer(
    request: RuntimeRequest<{ consumerId: string }>,
  ): Promise<TSystemContext | undefined> {
    return this.adapter.getSystemContext(request)
  }

  getConsumerContext(
    request: RuntimeRequest<{ consumerId: string }>,
  ): Promise<TSystemContext | undefined> {
    return this.adapter.getSystemContext(request)
  }
}
