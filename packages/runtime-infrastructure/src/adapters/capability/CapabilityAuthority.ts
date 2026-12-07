import type { CapabilityService } from './CapabilityService'

export class CapabilityAuthority {
  constructor(private readonly service: CapabilityService) {}

  resolve(request: { requestId: string; capabilityId: string }) {
    return this.service.resolve(request.capabilityId)
  }
}
