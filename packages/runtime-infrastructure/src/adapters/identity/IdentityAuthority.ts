import type { IdentityService } from './IdentityService'

export class IdentityAuthority {
  constructor(private readonly service: IdentityService) {}

  resolve(request: {
    requestId: string
    consumerId: string
    consumerIdentityReference: string
  }) {
    return this.service.resolve(request.consumerId, request.consumerIdentityReference)
  }
}
