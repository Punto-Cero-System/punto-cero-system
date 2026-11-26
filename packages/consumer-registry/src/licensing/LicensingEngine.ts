import type { LicensePlan } from './LicensePlan';

export interface LicensingEngineInput {
  consumerId: string;
  capability: string;
}

export interface LicensingEngineOutput {
  allowed: boolean;
  reason: string;
}

/**
 * @deprecated Consumer-scoped licenses are not Core authority.
 * Use the organization LicenseProvider and workspace EntitlementResolver.
 */
export class LicensingEngine {
  /** Kept only for source compatibility. */
  setLicense(_license: LicensePlan): void {}

  getLicense(_consumerId: string): LicensePlan | undefined {
    return undefined;
  }

  evaluate(_input: LicensingEngineInput): LicensingEngineOutput {
    return {
      allowed: false,
      reason: 'Consumer-scoped licensing is disabled; resolve an Organization License and Workspace Entitlement in Core',
    };
  }
}