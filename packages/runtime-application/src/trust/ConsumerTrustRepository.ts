import type { ConsumerTrustConfiguration } from './ConsumerTrustConfiguration'
import type { ConsumerTrustRecord } from './ConsumerTrustRecord'

export type ConsumerTrustRepositoryResult<TValue> =
  | {
      status: 'resolved'
      value: TValue
    }
  | {
      status: 'unavailable'
      reason: 'authority-unavailable'
    }

export interface ConsumerTrustRepository<TRecord extends ConsumerTrustRecord = ConsumerTrustRecord> {
  getConsumerById(
    consumerId: string,
  ): Promise<ConsumerTrustRepositoryResult<TRecord | null>>
  getConsumerByReference(
    consumerReference: string,
  ): Promise<ConsumerTrustRepositoryResult<TRecord | null>>
  getConsumerConfiguration(
    consumerReference: string,
  ): Promise<ConsumerTrustRepositoryResult<ConsumerTrustConfiguration | null>>
  exists(
    consumerReference: string,
  ): Promise<ConsumerTrustRepositoryResult<boolean>>
  isEnabled(
    consumerReference: string,
  ): Promise<ConsumerTrustRepositoryResult<boolean>>
}
