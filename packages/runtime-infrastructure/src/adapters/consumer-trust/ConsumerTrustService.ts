interface ConsumerTrustRecord {
  readonly consumerReference: string
}

interface ConsumerTrustConfiguration {
  readonly issuer: string
  readonly audience: string
  readonly authorizedScopes: readonly string[]
}

type ConsumerTrustRepositoryResult<T> =
  | { status: 'resolved'; value: T }
  | { status: 'unavailable'; reason: 'authority-unavailable' }

interface ConsumerTrustRepository<TRecord extends ConsumerTrustRecord> {
  getConsumerById(id: string): Promise<ConsumerTrustRepositoryResult<TRecord | null>>
  getConsumerByReference(reference: string): Promise<ConsumerTrustRepositoryResult<TRecord | null>>
  getConsumerConfiguration(reference: string): Promise<ConsumerTrustRepositoryResult<ConsumerTrustConfiguration | null>>
  exists(reference: string): Promise<ConsumerTrustRepositoryResult<boolean>>
  isEnabled(reference: string): Promise<ConsumerTrustRepositoryResult<boolean>>
}

export interface ConsumerTrustServicePort {
  getConfigurationByReference(
    consumerReference: string,
  ): Promise<ConsumerTrustRepositoryResult<ConsumerTrustConfiguration>>
}

function unavailable<TValue>(): ConsumerTrustRepositoryResult<TValue> {
  return { status: 'unavailable', reason: 'authority-unavailable' }
}

export class ConsumerTrustService<TRecord extends ConsumerTrustRecord = ConsumerTrustRecord>
  implements ConsumerTrustServicePort {
  constructor(
    private readonly repository: ConsumerTrustRepository<TRecord>,
  ) {}

  async getConsumerById(
    consumerId: string,
  ): Promise<ConsumerTrustRepositoryResult<TRecord>> {
    const consumer = await this.repository.getConsumerById(consumerId)
    if (consumer.status === 'unavailable' || consumer.value === null) {
      return unavailable()
    }
    return this.getEnabledConsumer(consumer.value)
  }

  async getConsumerByReference(
    consumerReference: string,
  ): Promise<ConsumerTrustRepositoryResult<TRecord>> {
    const consumer = await this.repository.getConsumerByReference(consumerReference)
    if (consumer.status === 'unavailable' || consumer.value === null) {
      return unavailable()
    }
    return this.getEnabledConsumer(consumer.value, consumerReference)
  }

  private async getEnabledConsumer(
    consumer: TRecord,
    reference = consumer.consumerReference,
  ): Promise<ConsumerTrustRepositoryResult<TRecord>> {
    const exists = await this.repository.exists(reference)
    if (exists.status === 'unavailable' || !exists.value) {
      return unavailable()
    }

    const enabled = await this.repository.isEnabled(reference)
    if (enabled.status === 'unavailable' || !enabled.value) {
      return unavailable()
    }
    return { status: 'resolved', value: consumer }
  }

  async getConfigurationByReference(
    consumerReference: string,
  ): Promise<ConsumerTrustRepositoryResult<ConsumerTrustConfiguration>> {
    const consumer = await this.getConsumerByReference(consumerReference)
    if (consumer.status === 'unavailable') {
      return unavailable()
    }

    const configuration = await this.repository.getConsumerConfiguration(
      consumerReference,
    )
    if (
      configuration.status === 'unavailable'
      || configuration.value === null
      || !isValidConfiguration(configuration.value)
    ) {
      return unavailable()
    }

    return {
      status: 'resolved',
      value: {
        issuer: configuration.value.issuer,
        audience: configuration.value.audience,
        authorizedScopes: [...configuration.value.authorizedScopes],
      },
    }
  }
}

function isValidConfiguration(
  configuration: ConsumerTrustConfiguration,
): boolean {
  return typeof configuration.issuer === 'string'
    && configuration.issuer.trim().length > 0
    && typeof configuration.audience === 'string'
    && configuration.audience.trim().length > 0
    && Array.isArray(configuration.authorizedScopes)
    && configuration.authorizedScopes.every((scope) =>
      typeof scope === 'string' && scope.trim().length > 0
    )
}
