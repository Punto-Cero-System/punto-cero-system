import type {
  WorkspaceProvisioningRequest,
  WorkspaceProvisioningResolution,
} from 'punto-cero-runtime-contracts'

export interface ProvisioningAuthorityPort {
  resolveWorkspace(
    request: WorkspaceProvisioningRequest,
  ): Promise<WorkspaceProvisioningResolution>
}
