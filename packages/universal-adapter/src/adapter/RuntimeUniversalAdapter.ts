import type {
  ConsumerRuntimeEntryPort,
  RuntimeApplicationOperation,
  RuntimeApplicationResult,
} from 'punto-cero-runtime-application'
import type {
  CapabilityResolution,
  LicenseResolution,
  RuntimeRequest,
} from 'punto-cero-runtime-contracts'
import type {
  Capability,
  ConsumerAdapter,
  ConsumerMetadata,
  ConsumerStatus,
} from '../models/ConsumerAdapter'
import type {
  ConsumerInitialContext,
  ConsumerIntegrationRequest,
  ConsumerIntegrationResponse,
  UniversalConsumerAdapter,
} from '../models/ConsumerIntegrationContract'

type AdapterSystemContext = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
  locale?: unknown
  country?: unknown
}

export class RuntimeUniversalAdapter<
  TWorkspaceContext,
  TSystemContext extends AdapterSystemContext,
  TCapabilityContext = unknown,
  TInitialContext extends ConsumerInitialContext = ConsumerInitialContext,
> implements ConsumerAdapter, UniversalConsumerAdapter<
  RuntimeApplicationOperation,
  RuntimeApplicationResult<TWorkspaceContext, TSystemContext, TCapabilityContext>,
  TInitialContext
> {
  constructor(
    private readonly adapter: ConsumerAdapter,
    private readonly runtimeEntry: ConsumerRuntimeEntryPort<
      TWorkspaceContext,
      TSystemContext,
      TCapabilityContext,
      TInitialContext
    >,
  ) {}

  async initialize(): Promise<void> {
    this.runtimeEntry.initialize()

    try {
      await this.adapter.initialize()
    } catch (error) {
      this.runtimeEntry.shutdown()
      throw error
    }
  }

  shutdown(): void {
    this.runtimeEntry.shutdown()
  }

  getMetadata(): ConsumerMetadata {
    return this.adapter.getMetadata()
  }

  getCapabilities(): Capability[] {
    return this.adapter.getCapabilities()
  }

  getStatus(): ConsumerStatus {
    return this.adapter.getStatus()
  }

  execute(
    request: ConsumerIntegrationRequest<RuntimeApplicationOperation, TInitialContext>,
  ): Promise<ConsumerIntegrationResponse<
    RuntimeApplicationResult<TWorkspaceContext, TSystemContext, TCapabilityContext>,
    TInitialContext
  >> {
    return this.runtimeEntry.execute(request)
  }

  async getIdentityContext(
    request: RuntimeRequest<{ consumerId: string }>,
  ): Promise<TSystemContext['identity'] | undefined> {
    return (await this.getSystemContext(request))?.identity
  }

  async getOrganizationContext(
    request: RuntimeRequest<{ consumerId: string }>,
  ): Promise<TSystemContext['organization'] | undefined> {
    return (await this.getSystemContext(request))?.organization
  }

  async getWorkspaceContext(
    request: RuntimeRequest<{ workspaceId: string }>,
  ): Promise<TWorkspaceContext | undefined> {
    const response = await this.runtimeEntry.resolveWorkspaceContext(request)
    return response.data?.workspaceContext
  }

  async getLicenseContext(
    request: RuntimeRequest<{ licenseId: string }>,
  ): Promise<LicenseResolution | undefined> {
    const response = await this.runtimeEntry.resolveLicenseContext(request)
    return response.data ?? undefined
  }

  async getCapabilityContext(
    request: RuntimeRequest<{ capabilityIds: string[] }>,
  ): Promise<CapabilityResolution[] | undefined> {
    const response = await this.runtimeEntry.resolveCapabilities(request)
    return response.data ?? undefined
  }

  async getLocaleContext(
    request: RuntimeRequest<{ consumerId: string }>,
  ): Promise<TSystemContext['locale'] | undefined> {
    return (await this.getSystemContext(request))?.locale
  }

  async getCountryContext(
    request: RuntimeRequest<{ consumerId: string }>,
  ): Promise<TSystemContext['country'] | undefined> {
    return (await this.getSystemContext(request))?.country
  }

  async getSystemContext(
    request: RuntimeRequest<{ consumerId: string }>,
  ): Promise<TSystemContext | undefined> {
    const response = await this.runtimeEntry.resolveConsumerContext(request)
    return response.data?.context.systemContext
  }
}
