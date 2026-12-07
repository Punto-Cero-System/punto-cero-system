import type { CoreEvidenceResult, RuntimeEvidenceResult } from 'punto-cero-runtime-contracts'

export class RuntimeEvidenceAdapter {
  adapt(result: CoreEvidenceResult): RuntimeEvidenceResult {
    if (result.status === 'unavailable') {
      return result
    }

    const {
      sessionEvidence,
      identityEvidence,
      licenseEvidence,
      capabilityEvidence,
      workspaceEvidence,
    } = result.evidence
    return {
      status: 'available',
      inputs: {
        ...(sessionEvidence === undefined ? {} : { session: { evidence: sessionEvidence } }),
        ...(identityEvidence === undefined ? {} : { identity: { evidence: identityEvidence } }),
        ...(licenseEvidence === undefined ? {} : { license: { evidence: licenseEvidence } }),
        ...(capabilityEvidence === undefined ? {} : { capability: { evidence: capabilityEvidence } }),
        ...(workspaceEvidence === undefined ? {} : { workspace: { evidence: workspaceEvidence } }),
      },
    }
  }
}
