import type { SessionValidationResult } from 'punto-cero-runtime-contracts'
import type { RuntimeAuthorityResult } from './RuntimeAuthorityResult'

export interface SessionAuthorityRequest {
  requestId: string
  sessionReference: string
  evidence?: unknown
}

export interface SessionAuthorityPort {
  validate(
    request: SessionAuthorityRequest,
  ): Promise<RuntimeAuthorityResult<SessionValidationResult>>
}
