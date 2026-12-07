export type GlobalIdentityResolution =
  | {
      resolved: true
      consumerId: string
      consumerIdentityReference: string
      globalIdentityReference: string
    }
  | {
      resolved: false
      consumerId: string
      consumerIdentityReference: string
      reason: 'not-found' | 'unlinked' | 'ambiguous' | 'authority-unavailable'
    }
