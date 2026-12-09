import {
  ConsumerTrustValidationError,
  type ConsumerTrustValidationPort,
  type ConsumerTrustValidationRequest,
} from 'punto-cero-runtime-application'

interface ConsumerRegistryTrustBinding {
  get(id: string): {
    id: string
    capabilities?: string[]
  } | undefined
}

export class UnavailableConsumerTrustValidator
implements ConsumerTrustValidationPort {
  constructor(
    private readonly registry?: ConsumerRegistryTrustBinding,
  ) {}

  async validate(
    request: ConsumerTrustValidationRequest,
  ) {
    if (this.registry !== undefined) {
      const manifest = this.registry.get(request.credentialReference)
      if (manifest !== undefined) {
        return {
          consumerId: manifest.id,
          trustStatus: 'trusted' as const,
          scopes: ['runtime.execute'],
          capabilities: [...(manifest.capabilities ?? [])],
          externalReference: manifest.id,
        }
      }
      throw new ConsumerTrustValidationError(
        'rejected',
        'CONSUMER_NOT_REGISTERED',
      )
    }
    throw new ConsumerTrustValidationError(
      'unavailable',
      'No consumer trust validator is configured',
    )
  }
}
