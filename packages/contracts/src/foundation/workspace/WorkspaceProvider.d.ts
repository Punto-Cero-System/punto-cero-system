import type { WorkspaceReference } from './WorkspaceReference';
export interface WorkspaceProvider {
    getWorkspace(workspace_reference: string): Promise<WorkspaceReference | null>;
}
