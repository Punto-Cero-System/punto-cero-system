import type { Consumer } from 'punto-cero-contracts'

export type ConsumerCanonicalReference = Pick<Consumer, 'type' | 'version'>

export type ConsumerIdentityResolution =
  | {
      resolved: true
      consumerId: string
      status: Consumer['status']
      consumer: ConsumerCanonicalReference
    }
  | {
      resolved: false
      consumerId: string
      reason: 'not-found' | 'authority-unavailable'
    }
