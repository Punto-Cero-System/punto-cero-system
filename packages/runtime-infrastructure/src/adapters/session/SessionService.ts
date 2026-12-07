import type { SessionRecord, SessionRepository } from './SessionRepository'
import { UnavailableAuthorityProvider } from '../authorities/UnavailableAuthorityProvider'

export class SessionService {
  private readonly provider = new UnavailableAuthorityProvider()
  constructor(private readonly repository: SessionRepository) {}

  findByReference(sessionReference: string): Promise<SessionRecord | null> {
    return this.repository.findByReference(sessionReference)
  }

  async validate(_sessionReference: string): Promise<{
    status: 'unavailable'
    reason: 'authority-unavailable'
  }> {
    // A stored reference is not authenticated session evidence.
    return this.provider.toAuthorityResult()
  }
}
