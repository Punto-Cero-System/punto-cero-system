import type { CapabilityResolution, ContextEnvelope, ConsumerResolution, LicenseResolution, WorkspaceResolution } from 'punto-cero-runtime-contracts'
import type {
  CapabilityService,
  ConsumerRegistryService,
  ContextService,
  LicenseService,
  WorkspaceService,
} from 'punto-cero-runtime-services'
import type { RuntimeRequestContextCarrier } from 'punto-cero-runtime-services'
import { ContextTransformer } from '../transformers/ContextTransformer'

type SystemContextShape = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
}

export interface RuntimeServiceBindings<
  TWorkspaceContext,
  TSystemContext extends SystemContextShape,
  TCapabilityContext = unknown,
> {
  consumerRegistry: Pick<ConsumerRegistryService, 'getConsumer'>
  workspace: Pick<WorkspaceService<TWorkspaceContext>, 'resolveWorkspace' | 'getWorkspaceContext'>
  capability: Pick<CapabilityService, 'resolveCapability'>
  context: Pick<ContextService<TSystemContext, TCapabilityContext>, 'getContextEnvelope'>
  license: Pick<LicenseService, 'getLicense'>
}

export class RuntimeServiceAdapter<
  TWorkspaceContext,
  TSystemContext extends SystemContextShape,
  TCapabilityContext = unknown,
> {
  constructor(
    private readonly services: RuntimeServiceBindings<TWorkspaceContext, TSystemContext, TCapabilityContext>,
    private readonly contextTransformer = new ContextTransformer(),
    private readonly contextCarrier?: RuntimeRequestContextCarrier<
      TSystemContext,
      TCapabilityContext
    >,
  ) {}

  async resolveConsumerContext(consumerId: string): Promise<{
    resolution: ConsumerResolution
    context: ContextEnvelope<TSystemContext, TCapabilityContext>
  }> {
    const requestContext = this.contextCarrier?.getCurrent()
    const [resolution, context] = await Promise.all([
      this.services.consumerRegistry.getConsumer(consumerId),
      Promise.resolve(
        this.services.context.getContextEnvelope(requestContext?.contextEnvelope),
      ),
    ])

    return { resolution, context: this.contextTransformer.transform(context) }
  }

  async resolveWorkspaceContext(workspaceId: string): Promise<{
    resolution: WorkspaceResolution
    workspaceContext: TWorkspaceContext | undefined
  }> {
    const [resolution, workspaceContext] = await Promise.all([
      this.services.workspace.resolveWorkspace(workspaceId),
      this.services.workspace.getWorkspaceContext(workspaceId),
    ])

    return { resolution, workspaceContext }
  }

  resolveCapabilities(capabilityIds: string[]): Promise<CapabilityResolution[]> {
    return Promise.all(capabilityIds.map((id) => this.services.capability.resolveCapability(id)))
  }

  resolveLicenseContext(licenseId: string): Promise<LicenseResolution | undefined> {
    return this.services.license.getLicense(licenseId)
  }
}
