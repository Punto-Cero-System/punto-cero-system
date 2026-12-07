import type { CapabilityRecord, CapabilityRepository } from './CapabilityRepository'
import { UnavailableAuthorityProvider } from '../authorities/UnavailableAuthorityProvider'

export class CapabilityService {
  private readonly provider = new UnavailableAuthorityProvider()
  constructor(private readonly repository: CapabilityRepository) {}

  findById(capabilityId: string): Promise<CapabilityRecord | null> {
    return this.repository.findById(capabilityId)
  }

  async resolve(_capabilityId: string): Promise<{
    status: 'unavailable'
    reason: 'authority-unavailable'
  }> {
    // A capability reference or record is not validated authorization evidence.
    return this.provider.toAuthorityResult()
  }
}
