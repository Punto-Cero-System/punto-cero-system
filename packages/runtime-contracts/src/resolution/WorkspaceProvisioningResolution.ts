export interface WorkspaceProvisioningRequest {
  consumerId: string
  environment: string
}

export type WorkspaceProvisioningResolution =
  | { resolved: true; workspaceId: string }
  | { resolved: false; reason: 'not-assigned' | 'authority-unavailable' }
