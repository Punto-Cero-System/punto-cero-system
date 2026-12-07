import type { LicenseRecord, LicenseRepository } from './LicenseRepository'

export class MemoryLicenseRepository implements LicenseRepository {
  private readonly records: readonly LicenseRecord[]

  constructor(records: readonly LicenseRecord[] = []) {
    this.records = records.map(({ licenseId, state, active }) => ({
      licenseId,
      state,
      active,
    }))
  }

  async findById(licenseId: string): Promise<LicenseRecord | null> {
    const matches = this.records.filter((record) => record.licenseId === licenseId)
    return matches.length === 1 ? { ...matches[0] } : null
  }
}
