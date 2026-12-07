export class UnavailableWorkspaceAuthority {
  async resolve() {
    return { status: 'unavailable' as const, reason: 'authority-unavailable' as const }
  }
}
