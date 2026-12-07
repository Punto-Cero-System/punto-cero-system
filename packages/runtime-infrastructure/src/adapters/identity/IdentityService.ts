import type { IdentityRecord, IdentityRepository } from './IdentityRepository'
import { UnavailableAuthorityProvider } from '../authorities/UnavailableAuthorityProvider'

export class IdentityService {
  private readonly provider = new UnavailableAuthorityProvider()
  constructor(private readonly repository: IdentityRepository) {}

  findByReference(
    consumerId: string,
    consumerIdentityReference: string,
  ): Promise<IdentityRecord | null> {
    return this.repository.findByReference(consumerId, consumerIdentityReference)
  }

  async resolve(_consumerId: string, _consumerIdentityReference: string): Promise<{
    status: 'unavailable'
    reason: 'authority-unavailable'
  }> {
    // Identity references and repository records are not authenticated session evidence.
    return this.provider.toAuthorityResult()
  }
}
