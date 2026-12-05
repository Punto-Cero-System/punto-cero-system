import type { Consumer } from 'punto-cero-contracts'

export interface ConsumerResolution {
  consumerId: string
  status: Consumer['status']
  resolved: boolean
  reason?: string
}
