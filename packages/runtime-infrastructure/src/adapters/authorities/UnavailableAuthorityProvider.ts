export class UnavailableAuthorityProvider {
  getAvailability(): { readonly available: false; readonly reason: 'provider_not_configured' } {
    return { available: false, reason: 'provider_not_configured' }
  }

  toAuthorityResult(): { readonly status: 'unavailable'; readonly reason: 'authority-unavailable' } {
    switch (this.getAvailability().reason) {
      case 'provider_not_configured':
        return { status: 'unavailable', reason: 'authority-unavailable' }
    }
  }
}
