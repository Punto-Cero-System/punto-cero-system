import type {
  EvidenceResult,
  EvidenceVerificationRequest,
  RuntimeEvidenceVerificationPort,
} from '../ports/RuntimeEvidenceVerificationPort'

export class RuntimeEvidenceVerificationService implements RuntimeEvidenceVerificationPort {
  constructor(private readonly provider?: RuntimeEvidenceVerificationPort) {}

  async verify(request: EvidenceVerificationRequest): Promise<EvidenceResult> {
    if (
      typeof request.reference !== 'string'
      || request.reference.trim().length === 0
      || request.evidence === undefined
      || request.evidence === null
    ) {
      return { verified: false, status: 'rejected', reason: 'invalid_evidence_input' }
    }
    if (this.provider === undefined) {
      return { verified: false, status: 'unavailable', reason: 'provider_not_configured' }
    }

    let result: EvidenceResult
    try {
      result = await this.provider.verify(request)
    } catch {
      return { verified: false, status: 'unavailable', reason: 'evidence_verifier_failed' }
    }

    if (result === null || typeof result !== 'object') {
      return { verified: false, status: 'rejected', reason: 'invalid_verification_result' }
    }
    if (result.status === 'unavailable' || result.status === 'rejected') {
      return result.verified === false && typeof result.reason === 'string' && result.reason.trim()
        ? result
        : { verified: false, status: 'rejected', reason: 'invalid_verification_result' }
    }
    if (
      result.status !== 'verified'
      || result.verified !== true
      || typeof result.providerId !== 'string'
      || result.providerId.trim().length === 0
      || typeof result.evidenceId !== 'string'
      || result.evidenceId.trim().length === 0
      || result.reference !== request.reference
      || typeof result.issuedAt !== 'string'
      || !Number.isFinite(Date.parse(result.issuedAt))
    ) {
      return { verified: false, status: 'rejected', reason: 'invalid_verification_result' }
    }
    return result
  }
}
