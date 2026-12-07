import type { WorkspaceLaunchResolution } from 'punto-cero-runtime-contracts'
import type { RuntimeAuthorityResult } from './RuntimeAuthorityResult'

export interface WorkspaceAuthorityRequest {
  requestId: string
  sessionReference: string
  globalIdentityReference: string
  workspaceId: string
  evidence?: unknown
}

export interface WorkspaceAuthorityPort {
  resolve(
    request: WorkspaceAuthorityRequest,
  ): Promise<RuntimeAuthorityResult<WorkspaceLaunchResolution>>
}
