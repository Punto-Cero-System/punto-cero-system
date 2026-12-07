export interface LicenseRecord {
  readonly licenseId: string
  readonly state: string
  readonly active: boolean
}

export interface LicenseRepository {
  findById(licenseId: string): Promise<LicenseRecord | null>
}
