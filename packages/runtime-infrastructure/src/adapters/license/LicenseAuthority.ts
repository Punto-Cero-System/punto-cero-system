import type { LicenseService } from './LicenseService'

export class LicenseAuthority {
  constructor(private readonly service: LicenseService) {}

  resolve(request: { requestId: string; licenseId: string }) {
    return this.service.resolve(request.licenseId)
  }
}
