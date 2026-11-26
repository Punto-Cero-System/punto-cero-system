import type {
  ConsumerAssignment,
  Entitlement,
  ExecutionRequest,
  IdentityReference,
  LicenseReference,
  Membership,
  OrganizationReference,
  WorkspaceReference,
} from 'punto-cero-contracts';
import type { ConsumerRegistry } from '../registry';

/** Legacy adapter input is fail-closed because it lacks resolved Core evidence. */
export interface AuthorizationEngineInput {
  consumerId: string;
  capability: string;
  context: Record<string, unknown>;
  identity: Record<string, unknown>;
}

export interface CoreAuthorizationRule {
  policy_reference: string;
  effect: 'ALLOW' | 'DENY';
  consumer_reference: string;
  capability_reference: string;
  action: string;
  membership_scope: 'organization' | 'workspace';
  role_references: readonly string[];
  organization_reference?: string;
  workspace_reference?: string;
}

export interface CoreAuthorizationInput {
  request: ExecutionRequest;
  identity: IdentityReference;
  organization: OrganizationReference;
  workspace: WorkspaceReference;
  organization_membership: Membership;
  workspace_membership: Membership;
  license: LicenseReference;
  entitlement: Entitlement;
  assignment: ConsumerAssignment;
}

export interface AuthorizationEngineOutput {
  decision: 'allowed' | 'denied';
  reason: string;
  policyId?: string;
  organizationMembershipReference?: string;
  workspaceMembershipReference?: string;
}

function isCurrent(
  status: string,
  valid_from: string | undefined,
  valid_until: string | undefined,
  now: Date,
): boolean {
  if (status !== 'active' && status !== 'trial') return false;
  const from = valid_from ? Date.parse(valid_from) : Number.NEGATIVE_INFINITY;
  const until = valid_until ? Date.parse(valid_until) : Number.POSITIVE_INFINITY;
  if (!Number.isFinite(from) && from !== Number.NEGATIVE_INFINITY) return false;
  if (!Number.isFinite(until) && until !== Number.POSITIVE_INFINITY) return false;
  return from <= now.getTime() && now.getTime() < until;
}

function deny(reason: string, policyId?: string): AuthorizationEngineOutput {
  return { decision: 'denied', reason, policyId };
}

/**
 * The sole Core policy decision authority. An empty policy set cannot authorize.
 */
export class AuthorizationEngine {
  constructor(
    private readonly registry: ConsumerRegistry,
    private readonly rules: readonly CoreAuthorizationRule[] = [],
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /** Compatibility entry point for the old adapter contract; never grants. */
  async authorize(_input: AuthorizationEngineInput): Promise<AuthorizationEngineOutput> {
    return deny(
      'Core authorization requires resolved identity, organization, workspace, membership, license, entitlement, and consumer assignment evidence',
      'core-evidence-required',
    );
  }

  async authorizeCore(input: CoreAuthorizationInput): Promise<AuthorizationEngineOutput> {
    const request = input.request;
    const now = this.clock();
    if (
      !request.request_id ||
      !request.identity_reference ||
      request.identity_reference !== input.identity.identity_reference ||
      input.identity.status !== 'active' ||
      !request.organization_reference ||
      request.organization_reference !== input.organization.organization_reference ||
      input.organization.status !== 'active' ||
      !input.organization.owner_reference ||
      !request.workspace_reference ||
      request.workspace_reference !== input.workspace.workspace_reference ||
      input.workspace.organization_reference !== input.organization.organization_reference ||
      input.workspace.status !== 'active' ||
      !request.consumer_reference ||
      !request.capability_reference ||
      !request.action
    ) {
      return deny('Core request or resolved authority references are invalid', 'core-reference-validation');
    }

    const orgMembership = input.organization_membership;
    const workspaceMembership = input.workspace_membership;
    if (
      orgMembership.scope !== 'organization' ||
      orgMembership.identity_reference !== input.identity.identity_reference ||
      orgMembership.organization_reference !== input.organization.organization_reference ||
      workspaceMembership.scope !== 'workspace' ||
      workspaceMembership.identity_reference !== input.identity.identity_reference ||
      workspaceMembership.organization_reference !== input.organization.organization_reference ||
      workspaceMembership.workspace_reference !== input.workspace.workspace_reference ||
      !isCurrent(orgMembership.status, orgMembership.valid_from, orgMembership.valid_until, now) ||
      !isCurrent(workspaceMembership.status, workspaceMembership.valid_from, workspaceMembership.valid_until, now)
    ) {
      return deny('Active organization and workspace memberships are required', 'membership-validation');
    }

    if (
      input.license.organization_reference !== input.organization.organization_reference ||
      !input.license.capability_references.includes(request.capability_reference) ||
      !isCurrent(input.license.status, input.license.valid_from, input.license.valid_until, now)
    ) {
      return deny('Organization license is inactive or does not include the capability', 'license-validation');
    }
    if (
      input.entitlement.workspace_reference !== input.workspace.workspace_reference ||
      input.entitlement.license_reference !== input.license.license_reference ||
      input.entitlement.capability_reference !== request.capability_reference ||
      !isCurrent(input.entitlement.status, input.entitlement.valid_from, input.entitlement.valid_until, now)
    ) {
      return deny('Workspace entitlement is inactive or does not match the request', 'entitlement-validation');
    }
    if (
      Object.keys(input.license.limits ?? {}).length > 0 ||
      Object.keys(input.entitlement.limits ?? {}).length > 0
    ) {
      return deny('No quota evaluator is configured for limited entitlements', 'quota-evaluation');
    }
    if (
      input.assignment.workspace_reference !== input.workspace.workspace_reference ||
      input.assignment.consumer_reference !== request.consumer_reference ||
      !isCurrent(input.assignment.status, input.assignment.valid_from, input.assignment.valid_until, now)
    ) {
      return deny('Consumer is not actively assigned to the workspace', 'consumer-assignment');
    }

    const consumer = await this.registry.getConsumer(request.consumer_reference);
    if (!consumer || consumer.status !== 'active' || consumer.consumerStatus === 'BLOCKED') {
      return deny('Consumer is missing, inactive, or blocked', 'consumer-registry');
    }
    if (!consumer.capabilities.includes(request.capability_reference)) {
      return deny('Capability is not declared by the registered consumer', 'consumer-capability');
    }

    const matchingRules = this.rules.filter((rule) => {
      const scopedRoles =
        rule.membership_scope === 'organization'
          ? orgMembership.role_references
          : workspaceMembership.role_references;
      return (
        rule.consumer_reference === request.consumer_reference &&
        rule.capability_reference === request.capability_reference &&
        rule.action === request.action &&
        (!rule.organization_reference ||
          rule.organization_reference === input.organization.organization_reference) &&
        (!rule.workspace_reference ||
          rule.workspace_reference === input.workspace.workspace_reference) &&
        rule.role_references.some((role) => scopedRoles.includes(role))
      );
    });
    const denyRule = matchingRules.find((rule) => rule.effect === 'DENY');
    if (denyRule) return deny('Explicit Core policy denied the request', denyRule.policy_reference);
    const allowRule = matchingRules.find((rule) => rule.effect === 'ALLOW');
    if (!allowRule) return deny('No explicit Core policy allows this request', 'no-matching-core-policy');

    return {
      decision: 'allowed',
      reason: 'Core policy allows the fully resolved execution request',
      policyId: allowRule.policy_reference,
      organizationMembershipReference: orgMembership.membership_reference,
      workspaceMembershipReference: workspaceMembership.membership_reference,
    };
  }
}