import type { WorkspaceResolution } from 'punto-cero-runtime-contracts'

export interface WorkspaceProvider<TWorkspaceContext> {
  registerWorkspace(workspace: TWorkspaceContext): Promise<WorkspaceResolution>
  resolveWorkspace(workspaceId: string): Promise<WorkspaceResolution>
  getWorkspaceContext(workspaceId: string): Promise<TWorkspaceContext | undefined>
}

export class WorkspaceService<TWorkspaceContext> {
  constructor(private readonly provider: WorkspaceProvider<TWorkspaceContext>) {}

  registerWorkspace(workspace: TWorkspaceContext): Promise<WorkspaceResolution> {
    return this.provider.registerWorkspace(workspace)
  }

  resolveWorkspace(workspaceId: string): Promise<WorkspaceResolution> {
    return this.provider.resolveWorkspace(workspaceId)
  }

  getWorkspaceContext(workspaceId: string): Promise<TWorkspaceContext | undefined> {
    return this.provider.getWorkspaceContext(workspaceId)
  }
}
