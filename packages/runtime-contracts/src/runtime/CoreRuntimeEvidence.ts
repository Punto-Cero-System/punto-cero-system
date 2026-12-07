/** Opaque evidence is not trusted merely because it matches this contract. */
export interface CoreRuntimeEvidence {
  readonly sessionEvidence?: unknown
  readonly identityEvidence?: unknown
  readonly licenseEvidence?: unknown
  readonly capabilityEvidence?: unknown
  readonly workspaceEvidence?: unknown
}

export type CoreEvidenceResult =
  | { readonly status: 'available'; readonly evidence: CoreRuntimeEvidence }
  | { readonly status: 'unavailable'; readonly reason: 'authority-unavailable' }

export interface CoreEvidenceProvider {
  getEvidence(request: { readonly requestId: string }): Promise<CoreEvidenceResult>
}
