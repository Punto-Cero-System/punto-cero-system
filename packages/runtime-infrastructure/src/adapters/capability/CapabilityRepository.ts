export interface CapabilityRecord {
  readonly capabilityId: string
  readonly enabled: boolean
}

export interface CapabilityRepository {
  findById(capabilityId: string): Promise<CapabilityRecord | null>
}
