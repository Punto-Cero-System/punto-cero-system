import type { ProvisioningAuthorityAdapter } from '../adapters/provisioning/ProvisioningAuthorityAdapter'
import type { CoreExecutionPort } from '../adapters/core-execution/CoreExecutionAdapter'
import type {
  AuthorizationService,
  CapabilityProvider,
  ConsumerRegistryProvider,
  ContextService,
  LicenseService,
  WorkspaceProvider,
} from 'punto-cero-runtime-services'

type SystemContextShape = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
}

export interface AuthorityAdapterBindings<
  TWorkspaceContext = unknown,
  TSystemContext extends SystemContextShape = SystemContextShape,
  TCapabilityContext = unknown,
> {
  consumerRegistry: Pick<ConsumerRegistryProvider, 'getConsumer'>
  workspace: Pick<
    WorkspaceProvider<TWorkspaceContext>,
    'resolveWorkspace' | 'getWorkspaceContext'
  >
  provisioning: ProvisioningAuthorityAdapter
  capability: Pick<CapabilityProvider, 'resolveCapability'>
  authorization: AuthorizationService
  context: Pick<
    ContextService<TSystemContext, TCapabilityContext>,
    'getContextEnvelope'
  >
  license: Pick<LicenseService, 'getLicense'>
  coreExecution?: CoreExecutionPort
}
