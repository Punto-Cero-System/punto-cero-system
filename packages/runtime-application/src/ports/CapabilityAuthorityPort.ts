import type { CapabilityResolution } from 'punto-cero-runtime-contracts'
import type { RuntimeAuthorityResult } from './RuntimeAuthorityResult'

export interface CapabilityAuthorityRequest {
  requestId: string
  capabilityId: string
  evidence?: unknown
}

export interface CapabilityAuthorityPort {
  resolve(
    request: CapabilityAuthorityRequest,
  ): Promise<RuntimeAuthorityResult<CapabilityResolution>>
}
