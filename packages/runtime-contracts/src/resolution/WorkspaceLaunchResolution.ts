import type { AuthorizationDecision } from './AuthorizationResolution'
import type { CapabilityResolution } from './CapabilityResolution'
import type { LicenseResolution } from './LicenseResolution'
import type { SessionValidationResult } from './SessionValidationResult'
import type { WorkspaceResolution } from './WorkspaceResolution'

export type WorkspaceLaunchResolution =
  | {
      resolved: true
      session: Extract<SessionValidationResult, { valid: true }>
      globalIdentityReference: string
      workspace: WorkspaceResolution & { resolved: true }
      license: LicenseResolution & { active: true }
      capability: CapabilityResolution & { enabled: true }
      authorization: Extract<AuthorizationDecision, { decision: 'allowed' }>
    }
  | {
      resolved: false
      globalIdentityReference?: string
      workspace?: WorkspaceResolution
      license?: LicenseResolution
      capability?: CapabilityResolution
      authorization?: AuthorizationDecision
      reason:
        | 'identity-unresolved'
        | 'license-invalid'
        | 'capability-disabled'
        | 'authorization-denied'
        | 'workspace-unresolved'
        | 'authority-unavailable'
    }
