/** Server-side trust configuration references; contains no credential material. */
export interface TrustedConsumerCredentialContext {
  consumerId: string
  issuer: string
  audience: string
  authorizedScopes: readonly string[]
  /** Opaque reference to credential configuration, not the credential itself. */
  credentialReference: string
  trustStatus: 'trusted' | 'pending' | 'untrusted' | 'revoked'
}
