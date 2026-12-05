import type { Consumer } from 'punto-cero-contracts'
import type { ConsumerResolution } from 'punto-cero-runtime-contracts'

export interface ConsumerRegistryProvider {
  registerConsumer(consumer: Consumer): Promise<ConsumerResolution>
  getConsumer(consumerId: string): Promise<ConsumerResolution>
  validateManifest(manifest: Consumer): Promise<ConsumerResolution>
}

export class ConsumerRegistryService {
  constructor(private readonly provider: ConsumerRegistryProvider) {}

  registerConsumer(consumer: Consumer): Promise<ConsumerResolution> {
    return this.provider.registerConsumer(consumer)
  }

  getConsumer(consumerId: string): Promise<ConsumerResolution> {
    return this.provider.getConsumer(consumerId)
  }

  validateManifest(manifest: Consumer): Promise<ConsumerResolution> {
    return this.provider.validateManifest(manifest)
  }
}
