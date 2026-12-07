export interface RuntimeEvidenceInputs {
  readonly session?: { readonly evidence: unknown }
  readonly identity?: { readonly evidence: unknown }
  readonly license?: { readonly evidence: unknown }
  readonly capability?: { readonly evidence: unknown }
  readonly workspace?: { readonly evidence: unknown }
}

export type RuntimeEvidenceResult =
  | { readonly status: 'available'; readonly inputs: RuntimeEvidenceInputs }
  | { readonly status: 'unavailable'; readonly reason: 'authority-unavailable' }
