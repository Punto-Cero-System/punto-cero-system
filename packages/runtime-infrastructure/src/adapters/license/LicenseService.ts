import type { LicenseRecord, LicenseRepository } from './LicenseRepository'
import { UnavailableAuthorityProvider } from '../authorities/UnavailableAuthorityProvider'

export class LicenseService {
  private readonly provider = new UnavailableAuthorityProvider()
  constructor(private readonly repository: LicenseRepository) {}

  findById(licenseId: string): Promise<LicenseRecord | null> {
    return this.repository.findById(licenseId)
  }

  async resolve(_licenseId: string): Promise<{
    status: 'unavailable'
    reason: 'authority-unavailable'
  }> {
    // A license reference or record is not validated evidence.
    return this.provider.toAuthorityResult()
  }
}
