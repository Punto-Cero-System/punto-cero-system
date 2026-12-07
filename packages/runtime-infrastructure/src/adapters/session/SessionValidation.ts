/** Evidence is untrusted until a verifier validates it. */
export interface SessionEvidence {
  readonly kind: string
}

export interface SessionValidationRequest {
  readonly requestId: string
  readonly sessionReference: string
  readonly evidence: SessionEvidence
}

export type SessionValidationResponse =
  | {
      readonly status: 'verified'
      readonly sessionReference: string
      readonly principalReference: string
      readonly expiresAt: string
      readonly issuedAt?: string
    }
  | {
      readonly status: 'rejected'
    }
  | {
      readonly status: 'unavailable'
      readonly reason: 'authority-unavailable'
    }

export interface SessionVerifier {
  verify(request: SessionValidationRequest): Promise<SessionValidationResponse>
}

export interface SessionEvidenceProvider {
  getEvidence(request: {
    readonly requestId: string
    readonly sessionReference: string
  }): Promise<
    | { readonly status: 'available'; readonly evidence: SessionEvidence }
    | { readonly status: 'unavailable'; readonly reason: 'authority-unavailable' }
  >
}
