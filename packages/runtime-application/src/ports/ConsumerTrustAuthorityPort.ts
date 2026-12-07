import type { VerifiedConsumerPrincipal } from 'punto-cero-runtime-contracts'
import type { ConsumerTrustValidationRequest } from './ConsumerTrustValidationPort'
import type { RuntimeAuthorityResult } from './RuntimeAuthorityResult'

export type ConsumerTrustAuthorityRequest = ConsumerTrustValidationRequest

export interface ConsumerTrustAuthorityPort {
  validate(
    request: ConsumerTrustAuthorityRequest,
  ): Promise<RuntimeAuthorityResult<VerifiedConsumerPrincipal>>
}
