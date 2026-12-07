import type { ConsumerTrustServicePort } from './ConsumerTrustService'
import { UnavailableAuthorityProvider } from '../authorities/UnavailableAuthorityProvider'

export class ConsumerTrustAuthority {
  private readonly provider = new UnavailableAuthorityProvider()
  constructor(
    private readonly service: ConsumerTrustServicePort,
  ) {}

  async validate(
    request: { requestId: string; credentialReference: string },
  ): Promise<{ status: 'unavailable'; reason: 'authority-unavailable' }> {
    const configuration = await this.service.getConfigurationByReference(
      request.credentialReference,
    )
    if (configuration.status === 'unavailable') {
      return configuration
    }

    return this.provider.toAuthorityResult()
  }
}
