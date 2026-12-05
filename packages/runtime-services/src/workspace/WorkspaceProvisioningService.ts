import type {
  WorkspaceProvisioningRequest,
  WorkspaceProvisioningResolution,
} from 'punto-cero-runtime-contracts'

export interface WorkspaceProvisioningService {
  resolveWorkspace(
    request: WorkspaceProvisioningRequest,
  ): Promise<WorkspaceProvisioningResolution>
}
