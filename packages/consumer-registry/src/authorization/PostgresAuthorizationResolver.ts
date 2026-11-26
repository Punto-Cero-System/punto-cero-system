function generateUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
import type {
  ConsumerAssignmentResolver,
  Entitlement,
  IdentityReference,
  LicenseReference,
  Membership,
  OrganizationReference,
  WorkspaceReference,
} from 'punto-cero-contracts';
import type {
  AuditRepositoryAdapter,
  ConsumerRepositoryAdapter,
  EntitlementRepositoryAdapter,
  GrantRepositoryAdapter,
  IdentityRepositoryAdapter,
  LicenseRepositoryAdapter,
  MembershipRepositoryAdapter,
  OrganizationRepositoryAdapter,
  WorkspaceRepositoryAdapter,
} from '../../../infrastructure/postgres/src/repositories';
import type { ConsumerRegistry } from '../registry';
import { DefaultConsumerRegistry } from '../registry';
import {
  AuthorizationEngine,
  type AuthorizationEngineOutput,
  type CoreAuthorizationInput,
} from './AuthorizationEngine';

export interface PostgresAuthorizationResolverInput {
  consumer_reference: string;
  capability_reference: string;
  identity_reference: string;
  organization_reference: string;
  workspace_reference: string;
}

export interface PostgresAuthorizationResolverOutput {
  decision: 'allowed' | 'denied';
  reason: string;
  policy_id?: string;
}

interface AuthorizationRepositories {
  identity: Pick<IdentityRepositoryAdapter, 'findByUserIdCore'>;
  organization: Pick<OrganizationRepositoryAdapter, 'findByReference'>;
  workspace: Pick<WorkspaceRepositoryAdapter, 'findByReference'>;
  membership: Pick<
    MembershipRepositoryAdapter,
    'findByIdentityAndOrganization' | 'findByIdentityAndWorkspace'
  >;
  license: Pick<LicenseRepositoryAdapter, 'findByOrganization'>;
  entitlement: Pick<EntitlementRepositoryAdapter, 'findByWorkspaceAndCapability'>;
  consumer: Pick<ConsumerRepositoryAdapter, 'findByConsumerId'>;
  grant: Pick<GrantRepositoryAdapter, 'insert'>;
  audit: Pick<AuditRepositoryAdapter, 'insert'>;
}

interface AuthorizationDependencies {
  repositories: AuthorizationRepositories;
  consumerRegistry: ConsumerRegistry;
  assignmentResolver: ConsumerAssignmentResolver;
}

function isConsumerType(
  value: string,
): value is 'legal' | 'medical' | 'business' | 'One' {
  return value === 'legal' || value === 'medical' || value === 'business' || value === 'One';
}

function toIsoString(value: Date | null): string | undefined {
  return value?.toISOString();
}

export class PostgresAuthorizationResolver {
  private readonly authorizationEngine: AuthorizationEngine;

  constructor(
    authorizationEngine?: AuthorizationEngine,
    private readonly dependencies?: AuthorizationDependencies,
  ) {
    this.authorizationEngine =
      authorizationEngine ??
      new AuthorizationEngine(
        dependencies?.consumerRegistry ?? new DefaultConsumerRegistry(),
      );
  }

  async authorize(
    input: PostgresAuthorizationResolverInput,
  ): Promise<PostgresAuthorizationResolverOutput> {
    const repositories = this.dependencies?.repositories;
    if (!repositories || !this.dependencies) {
      return {
        decision: 'denied',
        reason: 'PostgreSQL authorization dependencies are not configured',
      };
    }

    const requestId = generateUuid();
    const identity = await repositories.identity.findByUserIdCore(input.identity_reference);
    if (!identity || identity.status !== 'active') {
      return this.recordResult(
        input,
        requestId,
        { decision: 'denied', reason: 'Identity not found or not active' },
      );
    }

    const organization = await repositories.organization.findByReference(
      input.organization_reference,
    );
    if (!organization || organization.status !== 'active') {
      return this.recordResult(
        input,
        requestId,
        { decision: 'denied', reason: 'Organization not found or not active' },
        identity,
      );
    }

    const workspace = await repositories.workspace.findByReference(input.workspace_reference);
    if (
      !workspace ||
      workspace.status !== 'active' ||
      workspace.organization_reference !== organization.organization_reference
    ) {
      return this.recordResult(
        input,
        requestId,
        { decision: 'denied', reason: 'Workspace not found, inactive, or outside organization' },
        identity,
        organization,
      );
    }

    const [organizationMemberships, workspaceMemberships] = await Promise.all([
      repositories.membership.findByIdentityAndOrganization(
        identity.user_id_core,
        organization.organization_reference,
      ),
      repositories.membership.findByIdentityAndWorkspace(
        identity.user_id_core,
        workspace.workspace_reference,
      ),
    ]);
    const organizationMembership = organizationMemberships.find(
      (membership: any) =>
        membership.scope === 'organization' &&
        membership.identity_reference === identity.user_id_core &&
        membership.organization_reference === organization.organization_reference,
    );
    const workspaceMembership = workspaceMemberships.find(
      (membership: any) =>
        membership.scope === 'workspace' &&
        membership.identity_reference === identity.user_id_core &&
        membership.organization_reference === organization.organization_reference &&
        membership.workspace_reference === workspace.workspace_reference,
    );
    if (!organizationMembership || !workspaceMembership) {
      return this.recordResult(
        input,
        requestId,
        { decision: 'denied', reason: 'Organization and workspace memberships are required' },
        identity,
        organization,
      );
    }

    const licenses = await repositories.license.findByOrganization(
      organization.organization_reference,
    );
    const license = licenses.find((item: any) =>
      item.capability_references.includes(input.capability_reference),
    );
    if (!license) {
      return this.recordResult(
        input,
        requestId,
        { decision: 'denied', reason: 'Organization license does not include the capability' },
        identity,
        organization,
      );
    }

    const entitlements = await repositories.entitlement.findByWorkspaceAndCapability(
      workspace.workspace_reference,
      input.capability_reference,
    );
    const entitlement = entitlements.find(
      (item: any) => item.license_reference === license.license_reference,
    );
    if (!entitlement) {
      return this.recordResult(
        input,
        requestId,
        { decision: 'denied', reason: 'Workspace entitlement not found' },
        identity,
        organization,
      );
    }

    const consumerRecord = await repositories.consumer.findByConsumerId(
      input.consumer_reference,
    );
    if (!consumerRecord || consumerRecord.status !== 'active') {
      return this.recordResult(
        input,
        requestId,
        { decision: 'denied', reason: 'Consumer not found or not active' },
        identity,
        organization,
      );
    }
    if (!isConsumerType(consumerRecord.consumer_type)) {
      return this.recordResult(
        input,
        requestId,
        { decision: 'denied', reason: 'Consumer type is not supported by the registry' },
        identity,
        organization,
      );
    }

    const registeredConsumer = await this.dependencies.consumerRegistry.registerConsumer({
      consumerId: consumerRecord.consumer_id,
      consumerType: consumerRecord.consumer_type,
      consumerName: consumerRecord.consumer_name || consumerRecord.consumer_id,
      status: 'active',
      version: consumerRecord.version,
      registeredAt: consumerRecord.registered_at.toISOString(),
      capabilities: consumerRecord.capabilities,
    });
    if (!registeredConsumer) {
      return this.recordResult(
        input,
        requestId,
        { decision: 'denied', reason: 'Consumer could not be registered for authorization' },
        identity,
        organization,
      );
    }

    const assignment = await this.dependencies.assignmentResolver.resolveAssignment(
      workspace.workspace_reference,
      consumerRecord.consumer_id,
    );
    if (!assignment) {
      return this.recordResult(
        input,
        requestId,
        { decision: 'denied', reason: 'Consumer is not assigned to the workspace' },
        identity,
        organization,
      );
    }

    const request = {
      request_id: requestId,
      identity_reference: identity.user_id_core,
      organization_reference: organization.organization_reference,
      workspace_reference: workspace.workspace_reference,
      consumer_reference: consumerRecord.consumer_id,
      capability_reference: input.capability_reference,
      action: input.capability_reference.split('.').at(-1) ?? '',
      payload: {},
      timestamp: new Date().toISOString(),
    };

    const coreInput: CoreAuthorizationInput = {
      request,
      identity: {
        identity_reference: identity.user_id_core,
        provider_reference: identity.user_id_core,
        status: identity.status as IdentityReference['status'],
      },
      organization: {
        organization_reference: organization.organization_reference,
        owner_reference: organization.owner_reference,
        status: organization.status as OrganizationReference['status'],
      },
      workspace: {
        workspace_reference: workspace.workspace_reference,
        organization_reference: workspace.organization_reference,
        status: workspace.status as WorkspaceReference['status'],
      },
      organization_membership: {
        membership_reference: organizationMembership.membership_reference,
        identity_reference: organizationMembership.identity_reference,
        organization_reference: organizationMembership.organization_reference,
        scope: 'organization',
        role_references: organizationMembership.role_references,
        status: organizationMembership.status as Membership['status'],
        valid_from: toIsoString(organizationMembership.valid_from),
        valid_until: toIsoString(organizationMembership.valid_until),
      },
      workspace_membership: {
        membership_reference: workspaceMembership.membership_reference,
        identity_reference: workspaceMembership.identity_reference,
        organization_reference: workspaceMembership.organization_reference,
        workspace_reference: workspace.workspace_reference,
        scope: 'workspace',
        role_references: workspaceMembership.role_references,
        status: workspaceMembership.status as Membership['status'],
        valid_from: toIsoString(workspaceMembership.valid_from),
        valid_until: toIsoString(workspaceMembership.valid_until),
      },
      license: {
        license_reference: license.license_reference,
        organization_reference: license.organization_reference,
        status: license.status as LicenseReference['status'],
        capability_references: license.capability_references,
        limits: license.limits,
        valid_from: toIsoString(license.valid_from),
        valid_until: toIsoString(license.valid_until),
      },
      entitlement: {
        entitlement_reference: entitlement.entitlement_reference,
        workspace_reference: entitlement.workspace_reference,
        license_reference: entitlement.license_reference,
        capability_reference: entitlement.capability_reference,
        status: entitlement.status as Entitlement['status'],
        limits: entitlement.limits,
        valid_from: toIsoString(entitlement.valid_from),
        valid_until: toIsoString(entitlement.valid_until),
      },
      assignment,
    };

    const result = await this.authorizationEngine.authorizeCore(coreInput);
    return this.recordResult(input, requestId, result, identity, organization);
  }

  private async recordResult(
    input: PostgresAuthorizationResolverInput,
    requestId: string,
    result: AuthorizationEngineOutput,
    identity?: Awaited<ReturnType<IdentityRepositoryAdapter['findByUserIdCore']>>,
    organization?: Awaited<ReturnType<OrganizationRepositoryAdapter['findByReference']>>,
  ): Promise<PostgresAuthorizationResolverOutput> {
    if (this.dependencies) {
      await this.dependencies.repositories.grant.insert({
        grant_id: generateUuid(),
        consumer_reference: input.consumer_reference,
        decision: result.decision === 'allowed' ? 'ALLOW' : 'DENY',
        policy_id: null,
      });

      if (identity) {
        await this.dependencies.repositories.audit.insert({
          event_id: generateUuid(),
          event_type: 'authorization',
          aggregate_type: 'identity',
          aggregate_id: identity.id,
          user_id_core: identity.user_id_core,
          organization_id: organization?.organization_reference ?? null,
          tenant_id: identity.user_id_core,
          vertical_id: 'system',
          timestamp: new Date(),
          source: 'postgres-authorization-resolver',
          version: 1,
          metadata: {
            decision: result.decision,
            reason: result.reason,
            policy_id: result.policyId ?? null,
            consumer_reference: input.consumer_reference,
            capability_reference: input.capability_reference,
            workspace_reference: input.workspace_reference,
          },
          correlation_id: null,
          request_id: requestId,
        });
      }
    }

    return {
      decision: result.decision,
      reason: result.reason,
      ...(result.policyId ? { policy_id: result.policyId } : {}),
    };
  }
}
