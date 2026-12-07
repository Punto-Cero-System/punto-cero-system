import type { CoreRuntimeEvidence } from 'punto-cero-runtime-contracts'

export interface CoreEvidenceContext {
  readonly requestId: string
  readonly consumerId: string
  readonly workspaceId: string
  readonly capabilities: readonly string[]
}

export interface CoreEvidenceStatement extends CoreEvidenceContext {
  readonly issuer: string
  readonly timestamp: string
  readonly signature: string
  readonly evidence: CoreRuntimeEvidence
}

export interface ContextualCoreEvidenceProvider {
  getEvidence(context: CoreEvidenceContext): Promise<
    | { readonly status: 'available'; readonly statement: CoreEvidenceStatement }
    | { readonly status: 'unavailable'; readonly reason: string }
  >
}
