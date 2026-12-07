import type { CoreEvidenceProvider, CoreEvidenceResult, RuntimeEvidenceInputs, RuntimeEvidenceResult } from 'punto-cero-runtime-contracts'
import type { RuntimeEvidenceVerificationPort } from './RuntimeEvidenceVerificationPort'

export type { RuntimeEvidenceInputs, RuntimeEvidenceResult }

export interface RuntimeEvidenceAdapterPort {
  adapt(result: CoreEvidenceResult): RuntimeEvidenceResult
}

export interface RuntimeEvidenceDependencies {
  readonly provider: CoreEvidenceProvider
  readonly adapter: RuntimeEvidenceAdapterPort
  readonly verifier?: RuntimeEvidenceVerificationPort
}
