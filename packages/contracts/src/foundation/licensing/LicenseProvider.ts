import type { LicenseReference } from './LicenseReference';

export interface LicenseProvider {
  getLicense(license_reference: string): Promise<LicenseReference | null>;
  getLicensesForOrganization(
    organization_reference: string,
  ): Promise<readonly LicenseReference[]>;
}
