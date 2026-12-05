import type { ConsumerIdentityResolution } from 'punto-cero-runtime-contracts'

export interface ConsumerIdentityService {
  resolveConsumer(consumerId: string): Promise<ConsumerIdentityResolution>
}
