export class UnavailableSessionAuthority {
  async validate() {
    return { status: 'unavailable' as const, reason: 'authority-unavailable' as const }
  }
}
