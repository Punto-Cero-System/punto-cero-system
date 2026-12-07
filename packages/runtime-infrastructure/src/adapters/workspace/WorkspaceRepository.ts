export interface WorkspaceRecord {
  readonly workspaceId: string
  readonly enabled: boolean
}

export interface WorkspaceRepository {
  findById(workspaceId: string): Promise<WorkspaceRecord | null>
}
