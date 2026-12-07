import {
  ConsumerTrustValidationError,
  type ConsumerTrustValidationPort,
  type ConsumerTrustValidationRequest,
} from 'punto-cero-runtime-application'

export class UnavailableConsumerTrustValidator
implements ConsumerTrustValidationPort {
  async validate(
    _request: ConsumerTrustValidationRequest,
  ): Promise<never> {
    throw new ConsumerTrustValidationError(
      'unavailable',
      'No consumer trust validator is configured',
    )
  }
}
