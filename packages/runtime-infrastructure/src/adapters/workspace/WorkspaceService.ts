import type { WorkspaceRecord, WorkspaceRepository } from './WorkspaceRepository'
import { UnavailableAuthorityProvider } from '../authorities/UnavailableAuthorityProvider'

export class WorkspaceService {
  private readonly provider = new UnavailableAuthorityProvider()
  constructor(private readonly repository: WorkspaceRepository) {}

  findById(workspaceId: string): Promise<WorkspaceRecord | null> {
    return this.repository.findById(workspaceId)
  }

  async resolve(_workspaceId: string): Promise<{
    status: 'unavailable'
    reason: 'authority-unavailable'
  }> {
    // A workspace reference or record is not validated evidence.
    return this.provider.toAuthorityResult()
  }
}
