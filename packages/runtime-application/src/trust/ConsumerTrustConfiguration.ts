export interface ConsumerTrustConfiguration {
  readonly issuer: string
  readonly audience: string
  readonly authorizedScopes: readonly string[]
}
