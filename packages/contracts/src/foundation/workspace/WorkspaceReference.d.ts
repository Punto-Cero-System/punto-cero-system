export type WorkspaceStatus = 'active' | 'inactive' | 'suspended' | 'closed';
export interface WorkspaceReference {
    workspace_reference: string;
    organization_reference: string;
    status: WorkspaceStatus;
}
