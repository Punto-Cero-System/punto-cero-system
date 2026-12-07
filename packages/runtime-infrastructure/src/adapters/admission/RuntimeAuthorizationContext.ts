import type {
  CapabilityResolution,
  GlobalIdentityResolution,
  LicenseResolution,
  SessionValidationResult,
  VerifiedConsumerPrincipal,
  WorkspaceLaunchResolution,
} from 'punto-cero-runtime-contracts'

export interface RuntimeAuthorizationContext {
  readonly consumerPrincipal?: VerifiedConsumerPrincipal
  readonly sessionValidation?: SessionValidationResult
  readonly globalIdentityResolution?: GlobalIdentityResolution
  readonly licenseResolution?: LicenseResolution
  readonly capabilityResolutions?: readonly CapabilityResolution[]
  readonly workspaceLaunchResolution?: WorkspaceLaunchResolution
}
