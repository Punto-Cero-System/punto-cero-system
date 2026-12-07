import type { CapabilityRecord, CapabilityRepository } from './CapabilityRepository'

export class MemoryCapabilityRepository implements CapabilityRepository {
  private readonly records: readonly CapabilityRecord[]

  constructor(records: readonly CapabilityRecord[] = []) {
    this.records = records.map(({ capabilityId, enabled }) => ({ capabilityId, enabled }))
  }

  async findById(capabilityId: string): Promise<CapabilityRecord | null> {
    const matches = this.records.filter((record) => record.capabilityId === capabilityId)
    return matches.length === 1 ? { ...matches[0] } : null
  }
}
