import type {
  WorkspaceProvisioningRequest,
  WorkspaceProvisioningResolution,
} from 'punto-cero-runtime-contracts'

export interface ProvisioningAuthorityAdapter {
  resolveWorkspace(
    request: WorkspaceProvisioningRequest,
  ): Promise<WorkspaceProvisioningResolution>
}
