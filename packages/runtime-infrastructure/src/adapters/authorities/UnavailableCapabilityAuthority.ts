export class UnavailableCapabilityAuthority {
  async resolve() {
    return { status: 'unavailable' as const, reason: 'authority-unavailable' as const }
  }
}
