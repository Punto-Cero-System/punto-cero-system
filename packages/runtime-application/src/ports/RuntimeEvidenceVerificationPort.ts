import type { AuthorityName } from '../orchestration/AuthorityExecutionContext'
import type { AuthorityPipelineResolution } from './AuthorityOrchestratorPort'

export type EvidenceVerificationDomain = Exclude<AuthorityName, 'consumerTrust'>

export interface EvidenceVerificationRequest {
  readonly requestId: string
  readonly domain: EvidenceVerificationDomain
  readonly reference: string
  readonly evidence: unknown
  readonly resolution: AuthorityPipelineResolution
}

export type EvidenceResult =
  | {
      readonly status: 'verified'
      readonly verified: true
      readonly providerId: string
      readonly evidenceId: string
      readonly reference: string
      readonly issuedAt: string
    }
  | {
      readonly status: 'unavailable' | 'rejected'
      readonly verified: false
      readonly reason: string
    }

export interface RuntimeEvidenceVerificationPort {
  verify(request: EvidenceVerificationRequest): Promise<EvidenceResult>
}
