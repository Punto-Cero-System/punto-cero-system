import type { AdmissionPort, AdmissionRequest } from './AdmissionPort'
import type { AdmissionResult } from './AdmissionResult'

export class AdmissionPolicy implements AdmissionPort {
  evaluate(request: AdmissionRequest): AdmissionResult {
    const context = request.authorityExecutionContext
    if (
      context?.consumerPrincipal === undefined
      || context.sessionValidation === undefined
      || context.globalIdentityResolution === undefined
      || context.licenseResolution === undefined
      || context.capabilityResolutions === undefined
      || context.capabilityResolutions.length === 0
      || context.workspaceLaunchResolution === undefined
    ) {
      return { status: 'unavailable', reason: 'Authority pipeline did not produce a complete context' }
    }

    if (
      request.verifiedPrincipal === undefined
      || request.verifiedPrincipal.trustStatus !== 'trusted'
      || context.consumerPrincipal.trustStatus !== 'trusted'
      || request.consumerId !== request.verifiedPrincipal.consumerId
      || request.consumerId !== context.consumerPrincipal.consumerId
      || !context.sessionValidation.valid
      || !context.globalIdentityResolution.resolved
      || !context.licenseResolution.active
      || context.capabilityResolutions.some(({ enabled }) => !enabled)
      || !context.workspaceLaunchResolution.resolved
    ) {
      return { status: 'rejected', reason: 'Authority pipeline did not permit admission' }
    }

    return { status: 'admitted' }
  }
}
