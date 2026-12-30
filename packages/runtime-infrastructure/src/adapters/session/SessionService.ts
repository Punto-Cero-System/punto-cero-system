import type { SessionRecord, SessionRepository } from './SessionRepository'
import type { SessionEvidenceProvider, SessionVerifier } from './SessionValidation'
import type { SessionValidationResult } from 'punto-cero-runtime-contracts'
import { UnavailableAuthorityProvider } from '../authorities/UnavailableAuthorityProvider'

export class SessionService {
  private readonly provider = new UnavailableAuthorityProvider()
  constructor(
    private readonly repository: SessionRepository,
    private readonly verifier?: SessionVerifier,
    private readonly evidenceProvider?: SessionEvidenceProvider,
  ) {}

  findByReference(sessionReference: string): Promise<SessionRecord | null> {
    return this.repository.findByReference(sessionReference)
  }

  async validate(sessionReference: string, requestId?: string): Promise<
    | { status: 'unavailable'; reason: 'authority-unavailable' }
    | { status: 'resolved'; resolution: SessionValidationResult }
  > {
    const unavailable = () => this.provider.toAuthorityResult()
    if (!this.verifier || !this.evidenceProvider || !requestId?.trim() || !sessionReference.trim()) {
      return unavailable()
    }
    try {
      const supplied = await this.evidenceProvider.getEvidence({ requestId, sessionReference })
      if (supplied.status !== 'available') return unavailable()
      const result = await this.verifier.verify({ requestId, sessionReference, evidence: supplied.evidence })
      if (result.status === 'unavailable') return unavailable()
      const invalid = (reason: 'invalid' | 'expired' | 'not-found') => ({
        status: 'resolved' as const,
        resolution: { valid: false as const, sessionReference, reason },
      })
      if (result.status !== 'verified') return invalid('invalid')
      if (result.sessionReference !== sessionReference || !result.principalReference?.trim()) return invalid('invalid')
      const expires = Date.parse(result.expiresAt)
      if (!Number.isFinite(expires)) return invalid('invalid')
      if (expires <= Date.now()) return invalid('expired')
      if (result.issuedAt !== undefined) {
        const issued = Date.parse(result.issuedAt)
        if (!Number.isFinite(issued) || issued > Date.now() || issued >= expires) return invalid('invalid')
      }
      const stored = await this.repository.findByReference(sessionReference)
      if (!stored) return invalid('not-found')
      if (stored.sessionReference !== sessionReference || stored.principalReference !== result.principalReference) return invalid('invalid')
      if (expires <= Date.now()) return invalid('expired')
      return { status: 'resolved', resolution: {
        valid: true, sessionReference, principalReference: result.principalReference,
        expiresAt: result.expiresAt, issuedAt: result.issuedAt,
      } }
    } catch {
      return unavailable()
    }
  }
}
