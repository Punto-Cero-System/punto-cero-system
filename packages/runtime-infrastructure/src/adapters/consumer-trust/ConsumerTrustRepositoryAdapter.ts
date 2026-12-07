export interface ConsumerTrustRepositoryUnavailable {
  readonly status: 'unavailable'
  readonly reason: 'authority-unavailable'
}

interface InMemoryConsumerTrustRecord {
  readonly consumerId: string
  readonly consumerReference: string
  readonly enabled: boolean
  readonly issuer: string
  readonly audience: string
  readonly allowedScopes: readonly string[]
  readonly metadata: Readonly<Record<string, string>>
  readonly createdAt: string
  readonly updatedAt: string
}

type Resolved<TValue> = { status: 'resolved'; value: TValue }

const records: readonly InMemoryConsumerTrustRecord[] = [
  {
    consumerId: 'punto-cero-one',
    consumerReference: 'consumer-reference:punto-cero-one',
    enabled: true,
    issuer: 'in-memory-test-issuer',
    audience: 'system-runtime',
    allowedScopes: ['runtime.execute'],
    metadata: {},
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    consumerId: 'disabled-consumer',
    consumerReference: 'consumer-reference:disabled-consumer',
    enabled: false,
    issuer: 'in-memory-test-issuer',
    audience: 'system-runtime',
    allowedScopes: ['runtime.execute'],
    metadata: {},
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
]

function copyRecord(record: InMemoryConsumerTrustRecord): InMemoryConsumerTrustRecord {
  return {
    ...record,
    allowedScopes: [...record.allowedScopes],
    metadata: { ...record.metadata },
  }
}

export class ConsumerTrustRepositoryAdapter {
  async getConsumerById(
    consumerId: string,
  ): Promise<Resolved<InMemoryConsumerTrustRecord | null>> {
    const record = records.find((item) => item.consumerId === consumerId)
    return { status: 'resolved', value: record === undefined ? null : copyRecord(record) }
  }

  async getConsumerByReference(
    consumerReference: string,
  ): Promise<Resolved<InMemoryConsumerTrustRecord | null>> {
    const record = records.find((item) => item.consumerReference === consumerReference)
    return { status: 'resolved', value: record === undefined ? null : copyRecord(record) }
  }

  async getConsumerConfiguration(
    consumerReference: string,
  ): Promise<Resolved<{
    issuer: string
    audience: string
    authorizedScopes: readonly string[]
  } | null>> {
    const record = records.find((item) => item.consumerReference === consumerReference)
    return {
      status: 'resolved',
      value: record === undefined ? null : {
        issuer: record.issuer,
        audience: record.audience,
        authorizedScopes: [...record.allowedScopes],
      },
    }
  }

  async exists(consumerReference: string): Promise<Resolved<boolean>> {
    return {
      status: 'resolved',
      value: records.some((item) => item.consumerReference === consumerReference),
    }
  }

  async isEnabled(consumerReference: string): Promise<Resolved<boolean>> {
    return {
      status: 'resolved',
      value: records.some((item) =>
        item.consumerReference === consumerReference && item.enabled
      ),
    }
  }
}
