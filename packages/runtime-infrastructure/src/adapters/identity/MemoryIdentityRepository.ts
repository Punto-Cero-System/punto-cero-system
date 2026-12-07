import type { IdentityRecord, IdentityRepository } from './IdentityRepository'

export class MemoryIdentityRepository implements IdentityRepository {
  private readonly records: readonly IdentityRecord[]

  constructor(records: readonly IdentityRecord[] = []) {
    this.records = records.map(({
      consumerId,
      consumerIdentityReference,
      globalIdentityReference,
    }) => ({ consumerId, consumerIdentityReference, globalIdentityReference }))
  }

  async findByReference(
    consumerId: string,
    consumerIdentityReference: string,
  ): Promise<IdentityRecord | null> {
    const matches = this.records.filter((record) =>
      record.consumerId === consumerId
      && record.consumerIdentityReference === consumerIdentityReference
    )
    return matches.length === 1 ? { ...matches[0] } : null
  }
}
