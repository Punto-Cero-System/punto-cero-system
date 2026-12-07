import type { CoreEvidenceProvider, CoreEvidenceResult } from 'punto-cero-runtime-contracts'

export class UnavailableCoreEvidenceProvider implements CoreEvidenceProvider {
  async getEvidence(): Promise<CoreEvidenceResult> {
    return { status: 'unavailable', reason: 'authority-unavailable' }
  }
}
