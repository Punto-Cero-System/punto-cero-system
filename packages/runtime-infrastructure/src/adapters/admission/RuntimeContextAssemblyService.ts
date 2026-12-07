import type { RuntimeAuthorizationContext } from './RuntimeAuthorizationContext'

export class RuntimeContextAssemblyService {
  assemble(context?: RuntimeAuthorizationContext): RuntimeAuthorizationContext {
    return {
      consumerPrincipal: context?.consumerPrincipal,
      sessionValidation: context?.sessionValidation,
      globalIdentityResolution: context?.globalIdentityResolution,
      licenseResolution: context?.licenseResolution,
      capabilityResolutions: context?.capabilityResolutions === undefined
        ? undefined
        : [...context.capabilityResolutions],
      workspaceLaunchResolution: context?.workspaceLaunchResolution,
    }
  }
}
