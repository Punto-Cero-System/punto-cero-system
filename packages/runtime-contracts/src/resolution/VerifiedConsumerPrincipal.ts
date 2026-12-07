export interface VerifiedConsumerPrincipal {
  consumerId: string
  trustStatus: 'trusted' | 'pending' | 'untrusted' | 'revoked'
  scopes: string[]
  capabilities: string[]
  externalReference?: string
}
