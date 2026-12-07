import { MemoryConsumerTrustRepository } from '../adapters/consumer-trust/MemoryConsumerTrustRepository'

export function createConsumerTrustRepository(): Pick<
  MemoryConsumerTrustRepository,
  'getConsumerById' | 'getConsumerByReference' | 'getConsumerConfiguration' | 'exists' | 'isEnabled'
> {
  return new MemoryConsumerTrustRepository()
}
