import type { VerifiedConsumerPrincipal } from 'punto-cero-runtime-contracts'

export interface ConsumerTrustValidationRequest {
  requestId: string
  /** Untrusted lookup reference; it is not proof of caller identity. */
  credentialReference: string
}

export interface ConsumerTrustValidationPort {
  validate(
    request: ConsumerTrustValidationRequest,
  ): Promise<VerifiedConsumerPrincipal>
}

export class ConsumerTrustValidationError extends Error {
  constructor(
    readonly code: 'unavailable' | 'rejected',
    message: string,
  ) {
    super(message)
    this.name = 'ConsumerTrustValidationError'
  }
}
