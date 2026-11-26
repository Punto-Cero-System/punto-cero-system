import type {
  Entitlement,
  EntitlementResolutionInput,
  EntitlementResolver,
  LicenseProvider,
  LicenseReference,
} from '../../../contracts/src';

function indexUnique<T>(
  records: readonly T[],
  referenceOf: (record: T) => string,
  name: string,
): Map<string, T> {
  const result = new Map<string, T>();
  for (const record of records) {
    const reference = referenceOf(record);
    if (!reference || result.has(reference)) {
      throw new Error(name + ' reference is empty or duplicated');
    }
    result.set(reference, record);
  }
  return result;
}

/**
 * Organization-scoped license source. Records must be supplied explicitly;
 * this class has no built-in organizations, plans, or active licenses.
 */
export class ConfiguredOrganizationLicenseProvider implements LicenseProvider {
  private readonly licenses: Map<string, LicenseReference>;

  constructor(records: readonly LicenseReference[]) {
    this.licenses = indexUnique(
      records,
      (record) => record.license_reference,
      'license',
    );
  }

  async getLicense(license_reference: string): Promise<LicenseReference | null> {
    return this.licenses.get(license_reference) ?? null;
  }

  async getLicensesForOrganization(
    organization_reference: string,
  ): Promise<readonly LicenseReference[]> {
    if (!organization_reference) return [];
    return Array.from(this.licenses.values()).filter(
      (license) => license.organization_reference === organization_reference,
    );
  }
}

/** Resolves an exact workspace/license/capability entitlement tuple. */
export class ConfiguredWorkspaceEntitlementResolver implements EntitlementResolver {
  private readonly entitlements: Map<string, Entitlement>;

  constructor(records: readonly Entitlement[]) {
    this.entitlements = indexUnique(
      records,
      (record) => record.entitlement_reference,
      'entitlement',
    );
  }

  async resolveEntitlement(
    input: EntitlementResolutionInput,
  ): Promise<Entitlement | null> {
    if (
      !input.workspace_reference ||
      !input.license_reference ||
      !input.capability_reference
    ) {
      return null;
    }
    const matches = Array.from(this.entitlements.values()).filter(
      (entitlement) =>
        entitlement.workspace_reference === input.workspace_reference &&
        entitlement.license_reference === input.license_reference &&
        entitlement.capability_reference === input.capability_reference,
    );
    return matches.length === 1 ? matches[0] : null;
  }
}