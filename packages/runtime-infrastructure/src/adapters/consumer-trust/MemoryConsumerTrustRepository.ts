interface MemoryConsumerTrustRecord {
  readonly consumerId: string
  readonly enabled: boolean
  readonly issuerReference: string
  readonly audienceReference: string
  readonly allowedScopes: readonly string[]
  readonly credentialReference: string
  readonly metadata: Readonly<Record<string, string>>
}

type Resolved<T> = { status: 'resolved'; value: T }

function copy(record: MemoryConsumerTrustRecord): MemoryConsumerTrustRecord {
  return {
    consumerId: record.consumerId,
    enabled: record.enabled,
    issuerReference: record.issuerReference,
    audienceReference: record.audienceReference,
    allowedScopes: [...record.allowedScopes],
    credentialReference: record.credentialReference,
    metadata: { ...record.metadata },
  }
}

export class MemoryConsumerTrustRepository {
  private readonly records: readonly MemoryConsumerTrustRecord[]

  constructor(records: readonly MemoryConsumerTrustRecord[] = []) {
    this.records = records.map(copy)
  }

  private uniqueRecord(
    predicate: (record: MemoryConsumerTrustRecord) => boolean,
  ): MemoryConsumerTrustRecord | null {
    const matches = this.records.filter(predicate)
    if (matches.length !== 1) return null
    const record = matches[0]
    if (
      this.records.filter((item) => item.consumerId === record.consumerId).length !== 1
      || this.records.filter((item) => item.credentialReference === record.credentialReference).length !== 1
    ) return null
    return record
  }

  async findByConsumerId(consumerId: string): Promise<MemoryConsumerTrustRecord | null> {
    const record = this.uniqueRecord((item) => item.consumerId === consumerId)
    return record === null ? null : copy(record)
  }

  async findByCredentialReference(reference: string): Promise<MemoryConsumerTrustRecord | null> {
    const record = this.uniqueRecord((item) => item.credentialReference === reference)
    return record === null ? null : copy(record)
  }

  async findAllEnabled(): Promise<readonly MemoryConsumerTrustRecord[]> {
    return this.records
      .filter((record) =>
        record.enabled
        && this.uniqueRecord((item) => item.consumerId === record.consumerId) !== null
      )
      .map(copy)
  }

  async getConsumerById(consumerId: string): Promise<Resolved<{ consumerReference: string } | null>> {
    const record = await this.findByConsumerId(consumerId)
    return { status: 'resolved', value: record === null ? null : { consumerReference: record.credentialReference } }
  }

  async getConsumerByReference(reference: string): Promise<Resolved<{ consumerReference: string } | null>> {
    const record = await this.findByCredentialReference(reference)
    return { status: 'resolved', value: record === null ? null : { consumerReference: record.credentialReference } }
  }

  async getConsumerConfiguration(reference: string): Promise<Resolved<{
    issuer: string
    audience: string
    authorizedScopes: readonly string[]
  } | null>> {
    const record = await this.findByCredentialReference(reference)
    return {
      status: 'resolved',
      value: record === null ? null : {
        issuer: record.issuerReference,
        audience: record.audienceReference,
        authorizedScopes: record.allowedScopes,
      },
    }
  }

  async exists(reference: string): Promise<Resolved<boolean>> {
    return { status: 'resolved', value: await this.findByCredentialReference(reference) !== null }
  }

  async isEnabled(reference: string): Promise<Resolved<boolean>> {
    const record = await this.findByCredentialReference(reference)
    return { status: 'resolved', value: record !== null && record.enabled }
  }
}
