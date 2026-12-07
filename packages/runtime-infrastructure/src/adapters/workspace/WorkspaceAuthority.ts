import type { WorkspaceService } from './WorkspaceService'

export class WorkspaceAuthority {
  constructor(private readonly service: WorkspaceService) {}

  resolve(request: {
    requestId: string
    sessionReference: string
    globalIdentityReference: string
    workspaceId: string
  }) {
    return this.service.resolve(request.workspaceId)
  }
}
