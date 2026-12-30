import type { SessionVerifier, SessionValidationRequest, SessionValidationResponse } from './SessionValidation'
import type { OneNativeSessionClient } from './OneNativeSessionClient'

export interface CanonicalIdentityResolver {
  resolve(request: { requestId: string; source: 'one'; token: string; nativePrincipalReference: string; sessionReference: string }): Promise<
    | { status: 'resolved'; principalReference: string; nativePrincipalReference: string; sessionReference: string }
    | { status: 'rejected' | 'unavailable' }
  >
}

/** The resolver must be backed by an approved identity authority, never an email match. */
export class OneCanonicalSessionVerifier implements SessionVerifier {
  constructor(private readonly client: Pick<OneNativeSessionClient, 'verify'>,
    private readonly identities: CanonicalIdentityResolver) {}

  async verify(request: SessionValidationRequest): Promise<SessionValidationResponse> {
    const unavailable = { status: 'unavailable', reason: 'authority-unavailable' } as const
    try {
      const evidence = request.evidence as { kind: string; token?: unknown }
      if (!request.requestId.trim() || evidence.kind !== 'one-native-access' ||
          typeof evidence.token !== 'string' || !evidence.token) return unavailable
      const native = await this.client.verify(evidence.token, request.sessionReference)
      if (native.status === 'rejected') return { status: 'rejected' }
      if (native.status !== 'verified') return unavailable
      const facts = native.facts
      if (facts.sessionReference !== request.sessionReference) return unavailable
      const identity = await this.identities.resolve({
        requestId: request.requestId, source: 'one', token: evidence.token,
        nativePrincipalReference: facts.nativePrincipalReference,
        sessionReference: facts.sessionReference,
      })
      if (identity.status === 'rejected') return { status: 'rejected' }
      if (identity.status !== 'resolved') return unavailable
      if (!identity.principalReference.trim() ||
          identity.nativePrincipalReference !== facts.nativePrincipalReference ||
          identity.sessionReference !== facts.sessionReference) return unavailable
      if (!(Date.parse(facts.expiresAt) > Date.now())) return { status: 'rejected' }
      return { status: 'verified', sessionReference: facts.sessionReference,
        principalReference: identity.principalReference,
        issuedAt: facts.issuedAt, expiresAt: facts.expiresAt }
    } catch { return unavailable }
  }
}
