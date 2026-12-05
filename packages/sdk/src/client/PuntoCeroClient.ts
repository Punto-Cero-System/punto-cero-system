import type { RuntimeUniversalAdapter } from 'punto-cero-universal-adapter'
import { CapabilityClient } from '../capabilities/CapabilityClient'
import { ConsumerClient } from '../consumers/ConsumerClient'
import { ContextClient } from '../context/ContextClient'
import { WorkspaceClient } from '../workspace/WorkspaceClient'

export interface PuntoCeroClientConfig<
  TWorkspaceContext,
  TSystemContext extends Record<'identity' | 'organization' | 'workspace' | 'license', unknown>,
  TCapabilityContext = unknown,
> {
  runtimeAdapter: RuntimeUniversalAdapter<TWorkspaceContext, TSystemContext, TCapabilityContext>
}

export class PuntoCeroClient<
  TWorkspaceContext,
  TSystemContext extends Record<'identity' | 'organization' | 'workspace' | 'license', unknown>,
  TCapabilityContext = unknown,
> {
  readonly consumers: ConsumerClient<TWorkspaceContext, TSystemContext, TCapabilityContext>
  readonly workspaces: WorkspaceClient<TWorkspaceContext, TSystemContext, TCapabilityContext>
  readonly capabilities: CapabilityClient<TWorkspaceContext, TSystemContext, TCapabilityContext>
  readonly context: ContextClient<TWorkspaceContext, TSystemContext, TCapabilityContext>
  private readonly runtimeAdapter: PuntoCeroClientConfig<
    TWorkspaceContext,
    TSystemContext,
    TCapabilityContext
  >['runtimeAdapter']

  constructor(config: PuntoCeroClientConfig<TWorkspaceContext, TSystemContext, TCapabilityContext>) {
    this.consumers = new ConsumerClient(config.runtimeAdapter)
    this.workspaces = new WorkspaceClient(config.runtimeAdapter)
    this.capabilities = new CapabilityClient(config.runtimeAdapter)
    this.context = new ContextClient(config.runtimeAdapter)
    this.runtimeAdapter = config.runtimeAdapter
  }

  initialize(): Promise<void> {
    return this.runtimeAdapter.initialize()
  }

  shutdown(): void {
    this.runtimeAdapter.shutdown()
  }
}
