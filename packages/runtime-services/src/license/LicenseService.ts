import type { LicenseResolution } from 'punto-cero-runtime-contracts'

export interface LicenseProvider {
  getLicense(licenseId: string): Promise<LicenseResolution | undefined>
  getLicensesByConsumer(consumerId: string): Promise<LicenseResolution[]>
  updateLicenseState(licenseId: string, state: string, active: boolean): Promise<LicenseResolution>
}

export class LicenseService {
  constructor(private readonly provider: LicenseProvider) {}

  getLicense(licenseId: string): Promise<LicenseResolution | undefined> {
    return this.provider.getLicense(licenseId)
  }

  getLicensesByConsumer(consumerId: string): Promise<LicenseResolution[]> {
    return this.provider.getLicensesByConsumer(consumerId)
  }

  updateLicenseState(licenseId: string, state: string, active: boolean): Promise<LicenseResolution> {
    return this.provider.updateLicenseState(licenseId, state, active)
  }
}
