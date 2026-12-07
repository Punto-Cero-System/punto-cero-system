import type { VerifiedConsumerPrincipal } from 'punto-cero-runtime-contracts'
import type { AdmissionResult } from './AdmissionResult'
import type { RuntimeAuthorizationContext } from './RuntimeAuthorizationContext'

export interface AdmissionRequest {
  consumerId: string
  verifiedPrincipal?: VerifiedConsumerPrincipal
  authorityExecutionContext?: RuntimeAuthorizationContext
}

export interface AdmissionPort {
  evaluate(request: AdmissionRequest): AdmissionResult
}
