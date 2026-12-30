import type { SessionService } from './SessionService'

export class SessionAuthority {
  constructor(private readonly service: SessionService) {}

  validate(request: { requestId: string; sessionReference: string }) {
    return this.service.validate(request.sessionReference, request.requestId)
  }
}
