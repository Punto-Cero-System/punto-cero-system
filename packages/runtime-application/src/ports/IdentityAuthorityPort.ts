import type { GlobalIdentityResolution } from 'punto-cero-runtime-contracts'
import type { RuntimeAuthorityResult } from './RuntimeAuthorityResult'

export interface IdentityAuthorityRequest {
  requestId: string
  consumerId: string
  consumerIdentityReference: string
  evidence?: unknown
}

export interface IdentityAuthorityPort {
  resolve(
    request: IdentityAuthorityRequest,
  ): Promise<RuntimeAuthorityResult<GlobalIdentityResolution>>
}
