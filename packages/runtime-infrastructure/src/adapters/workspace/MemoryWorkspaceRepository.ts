import type { WorkspaceRecord, WorkspaceRepository } from './WorkspaceRepository'

export class MemoryWorkspaceRepository implements WorkspaceRepository {
  private readonly records: readonly WorkspaceRecord[]

  constructor(records: readonly WorkspaceRecord[] = []) {
    this.records = records.map(({ workspaceId, enabled }) => ({ workspaceId, enabled }))
  }

  async findById(workspaceId: string): Promise<WorkspaceRecord | null> {
    const matches = this.records.filter((record) => record.workspaceId === workspaceId)
    return matches.length === 1 ? { ...matches[0] } : null
  }
}
