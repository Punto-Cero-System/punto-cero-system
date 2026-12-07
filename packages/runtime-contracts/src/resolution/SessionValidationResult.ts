export type SessionValidationResult =
  | {
      valid: true
      sessionReference: string
      principalReference: string
      issuedAt?: string
      expiresAt: string
    }
  | {
      valid: false
      sessionReference: string
      reason: 'invalid' | 'expired' | 'revoked' | 'not-found' | 'authority-unavailable'
      issuedAt?: string
      expiresAt?: string
    }
