import type { LicenseResolution } from 'punto-cero-runtime-contracts'
import type { RuntimeAuthorityResult } from './RuntimeAuthorityResult'

export interface LicenseAuthorityRequest {
  requestId: string
  licenseId: string
  evidence?: unknown
}

export interface LicenseAuthorityPort {
  resolve(
    request: LicenseAuthorityRequest,
  ): Promise<RuntimeAuthorityResult<LicenseResolution>>
}
