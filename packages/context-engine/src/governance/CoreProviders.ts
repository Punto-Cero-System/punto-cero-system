import type {
  IdentityProvider,
  IdentityReference,
  IdentityResolutionInput,
  IdentityResolver,
  Membership,
  MembershipResolutionInput,
  MembershipResolver,
  OrganizationProvider,
  OrganizationReference,
  OrganizationResolver,
  WorkspaceProvider,
  WorkspaceReference,
  WorkspaceResolver,
} from 'punto-cero-contracts';

export interface IdentitySubjectBinding extends IdentityResolutionInput {
  identity_reference: string;
}

function uniqueByReference<T>(
  records: readonly T[],
  getter: (record: T) => string | undefined,
  label: string,
): Map<string, T> {
  const map = new Map<string, T>();
  for (const record of records) {
    const reference = getter(record)?.trim();
    if (!reference) {
      throw new Error(`${label} reference is empty`);
    }
    if (!map.has(reference)) {
      map.set(reference, record);
    }
  }
  return map;
}

/** Simple in-memory identity provider used as a neutral foundation implementation. */
export class PostgresIdentityProvider implements IdentityProvider {
  private readonly identities: Map<string, IdentityReference>;

  constructor(records: readonly IdentityReference[] = []) {
    this.identities = new Map();
    for (const record of records) {
      if (!record.identity_reference) {
        throw new Error('Identity reference is empty');
      }
      this.identities.set(record.identity_reference, record);
    }
  }

  async getIdentity(identity_reference: string): Promise<IdentityReference | null> {
    return this.identities.get(identity_reference) ?? null;
  }
}

/** ConfiguredIdentityProvider - Kept for backward compatibility and testing. */
export class ConfiguredIdentityProvider implements IdentityProvider {
  private readonly identities: Map<string, IdentityReference>;

  constructor(records: readonly IdentityReference[]) {
    this.identities = new Map();
    for (const record of records) {
      if (!record.identity_reference) {
        throw new Error('Identity reference is empty');
      }
      this.identities.set(record.identity_reference, record);
    }
  }

  async getIdentity(identity_reference: string): Promise<IdentityReference | null> {
    return this.identities.get(identity_reference) ?? null;
  }
}

/** Maps an already authenticated provider subject to a Core identity reference. */
export class ConfiguredIdentityResolver implements IdentityResolver {
  private readonly bindings: Map<string, string>;

  constructor(
    private readonly provider: IdentityProvider,
    bindings: readonly IdentitySubjectBinding[],
  ) {
    this.bindings = new Map();
    for (const binding of bindings) {
      const key = JSON.stringify([binding.provider_reference, binding.subject_reference]);
      if (!binding.provider_reference || !binding.subject_reference || !binding.identity_reference || this.bindings.has(key)) {
        throw new Error('Identity subject binding is empty or duplicated');
      }
      this.bindings.set(key, binding.identity_reference);
    }
  }

  async resolveIdentity(input: IdentityResolutionInput): Promise<IdentityReference | null> {
    if (!input.provider_reference || !input.subject_reference) {
      return null;
    }

    const key = JSON.stringify([input.provider_reference, input.subject_reference]);
    const identityReference = this.bindings.get(key);
    if (!identityReference) {
      return null;
    }

    const identity = await this.provider.getIdentity(identityReference);
    if (!identity || identity.status !== 'active' || identity.provider_reference !== input.provider_reference) {
      return null;
    }

    return identity;
  }
}

export class PostgresOrganizationProvider implements OrganizationProvider {
  private readonly organizations: Map<string, OrganizationReference>;

  constructor(records: readonly OrganizationReference[]) {
    this.organizations = uniqueByReference(
      records,
      (record) => record.organization_reference,
      'organization',
    );
  }

  async getOrganization(organization_reference: string): Promise<OrganizationReference | null> {
    return this.organizations.get(organization_reference) ?? null;
  }
}

export class CoreOrganizationResolver implements OrganizationResolver {
  constructor(private readonly provider: OrganizationProvider) {}

  async resolveOrganization(organization_reference: string): Promise<OrganizationReference | null> {
    if (!organization_reference) {
      return null;
    }

    const organization = await this.provider.getOrganization(organization_reference);
    if (
      !organization ||
      organization.organization_reference !== organization_reference ||
      !organization.owner_reference ||
      organization.status !== 'active'
    ) {
      return null;
    }

    return organization;
  }
}

export class ConfiguredWorkspaceProvider implements WorkspaceProvider {
  private readonly workspaces: Map<string, WorkspaceReference>;

  constructor(records: readonly WorkspaceReference[]) {
    this.workspaces = uniqueByReference(
      records,
      (record) => record.workspace_reference,
      'workspace',
    );
  }

  async getWorkspace(workspace_reference: string): Promise<WorkspaceReference | null> {
    return this.workspaces.get(workspace_reference) ?? null;
  }
}

export class CoreWorkspaceResolver implements WorkspaceResolver {
  constructor(private readonly provider: WorkspaceProvider) {}

  async resolveWorkspace(
    workspace_reference: string,
    organization_reference: string,
  ): Promise<WorkspaceReference | null> {
    if (!workspace_reference || !organization_reference) {
      return null;
    }

    const workspace = await this.provider.getWorkspace(workspace_reference);
    if (
      !workspace ||
      workspace.workspace_reference !== workspace_reference ||
      workspace.organization_reference !== organization_reference ||
      workspace.status !== 'active'
    ) {
      return null;
    }

    return workspace;
  }
}

export class ConfiguredMembershipResolver implements MembershipResolver {
  private readonly memberships: Map<string, Membership>;

  constructor(records: readonly Membership[]) {
    this.memberships = uniqueByReference(
      records,
      (record) => record.membership_reference,
      'membership',
    );
  }

  async resolveMemberships(input: MembershipResolutionInput): Promise<readonly Membership[]> {
    if (!input.identity_reference || !input.organization_reference || !input.workspace_reference) {
      return [];
    }

    return Array.from(this.memberships.values()).filter((membership) =>
      membership.identity_reference === input.identity_reference &&
      membership.organization_reference === input.organization_reference &&
      (membership.scope === 'organization' || membership.workspace_reference === input.workspace_reference),
    );
  }
}
