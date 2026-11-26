import type { WorkspaceReference } from './WorkspaceReference';

export interface WorkspaceResolver {
  resolveWorkspace(
    workspace_reference: string,
    organization_reference: string,
  ): Promise<WorkspaceReference | null>;
}