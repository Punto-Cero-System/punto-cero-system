import type {
  ConsumerAssignmentResolver,
  EntitlementResolver,
  ExecutionDecision,
  ExecutionGrantV4,
  ExecutionRequest,
  IdentityResolver,
  LicenseProvider,
  Membership,
  MembershipResolver,
  OrganizationResolver,
  WorkspaceResolver,
} from '../../contracts/src';

import {
  AuthorizationEngine,
  type AuthorizationEngineOutput,
} from '../../consumer-registry/src/authorization/AuthorizationEngine';
import { CoreGrantIssuer } from './CoreGrantIssuer';

export interface AuthenticatedSubject {
  provider_reference: string;
  subject_reference: string;
}

export interface CoreAuditEvent {
  request_id: string;
  stage: string;
  decision: 'ALLOW' | 'DENY';
  reason: string;
  occurred_at: string;
}

export interface CoreAuditSink {
  record(event: CoreAuditEvent): Promise<void>;
}

export interface CoreExecutionPipelineDependencies {
  identityResolver: IdentityResolver;
  organizationResolver: OrganizationResolver;
  workspaceResolver: WorkspaceResolver;
  membershipResolver: MembershipResolver;
  licenseProvider: LicenseProvider;
  entitlementResolver: EntitlementResolver;
  assignmentResolver: ConsumerAssignmentResolver;

  authorizationEngine: AuthorizationEngine;
  grantIssuer: CoreGrantIssuer;
  auditSink: CoreAuditSink;
  clock?: () => Date;
}

export interface CoreExecutionPipelineInput {
  request: ExecutionRequest;
  /**
   * Must come from a System Entry that has already verified authentication.
   * The current repository has no such production entry point yet.
   */
  authenticated_subject: AuthenticatedSubject;
}

export type CoreExecutionPipelineResult =
  | { decision: 'ALLOW'; grant: ExecutionGrantV4 }
  | { decision: 'DENY'; grant: null; reason: string };

function hasValue(value: string): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

function current(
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

function activeMembership(
  memberships: readonly Membership[],
  scope: 'organization' | 'workspace',
  workspace_reference: string,
  now: Date,
): Membership | null {
  const matches = memberships.filter((membership) => {
    if (membership.scope !== scope || membership.status !== 'active') return false;
    if (scope === 'workspace' && membership.workspace_reference !== workspace_reference) return false;
    const from = membership.valid_from ? Date.parse(membership.valid_from) : Number.NEGATIVE_INFINITY;
    const until = membership.valid_until ? Date.parse(membership.valid_until) : Number.POSITIVE_INFINITY;
    return (
      (Number.isFinite(from) || from === Number.NEGATIVE_INFINITY) &&
      (Number.isFinite(until) || until === Number.POSITIVE_INFINITY) &&
      from <= now.getTime() &&
      now.getTime() < until
    );
  });
  return matches.length === 1 ? matches[0] : null;
}

/** Core-only authorization orchestration. This class does not dispatch Runtime. */
export class CoreExecutionPipeline {
  private readonly clock: () => Date;

  constructor(private readonly dependencies: CoreExecutionPipelineDependencies) {
    this.clock = dependencies.clock ?? (() => new Date());
  }

  async execute(input: CoreExecutionPipelineInput): Promise<CoreExecutionPipelineResult> {
    const request = input?.request;
    const request_id = hasValue(request?.request_id) ? request.request_id : 'unidentified-request';
    try {
      if (
        !request ||
        !hasValue(request.request_id) ||
        !hasValue(request.identity_reference) ||
        !hasValue(request.organization_reference) ||
        !hasValue(request.workspace_reference) ||
        !hasValue(request.consumer_reference) ||
        !hasValue(request.capability_reference) ||
        !hasValue(request.action) ||
        !hasValue(request.timestamp) ||
        !input.authenticated_subject ||
        !hasValue(input.authenticated_subject.provider_reference) ||
        !hasValue(input.authenticated_subject.subject_reference)
      ) {
        return this.deny(request_id, 'request-validation', 'Required request or authenticated-subject references are missing');
      }
      if (!Number.isFinite(Date.parse(request.timestamp))) {
        return this.deny(request_id, 'request-validation', 'Request timestamp is invalid');
      }

      const now = this.clock();
      const identity = await this.dependencies.identityResolver.resolveIdentity(input.authenticated_subject);
      if (
        !identity ||
        identity.status !== 'active' ||
        identity.identity_reference !== request.identity_reference
      ) {
        return this.deny(request_id, 'identity-resolution', 'Authenticated subject did not resolve to the requested active Core identity');
      }

      const organization = await this.dependencies.organizationResolver.resolveOrganization(
        request.organization_reference,
      );
      if (!organization) {
        return this.deny(request_id, 'organization-resolution', 'Organization is missing or inactive');
      }
      const workspace = await this.dependencies.workspaceResolver.resolveWorkspace(
        request.workspace_reference,
        organization.organization_reference,
      );
      if (!workspace) {
        return this.deny(request_id, 'workspace-resolution', 'Workspace is missing, inactive, or belongs to another organization');
      }

      const memberships = await this.dependencies.membershipResolver.resolveMemberships({
        identity_reference: identity.identity_reference,
        organization_reference: organization.organization_reference,
        workspace_reference: workspace.workspace_reference,
      });
      const organizationMembership = activeMembership(
        memberships,
        'organization',
        workspace.workspace_reference,
        now,
      );
      const workspaceMembership = activeMembership(
        memberships,
        'workspace',
        workspace.workspace_reference,
        now,
      );
      if (!organizationMembership || !workspaceMembership) {
        return this.deny(request_id, 'membership-validation', 'Exactly one active organization and workspace membership is required');
      }

      const licenses = await this.dependencies.licenseProvider.getLicensesForOrganization(
        organization.organization_reference,
      );
      const licenseMatches = licenses.filter(
        (license) =>
          license.organization_reference === organization.organization_reference &&
          license.capability_references.includes(request.capability_reference) &&
          current(license.status, license.valid_from, license.valid_until, now),
      );
      if (licenseMatches.length !== 1) {
        return this.deny(request_id, 'license-evaluation', 'Exactly one active organization license must include the requested capability');
      }
      const license = licenseMatches[0];

      const entitlement = await this.dependencies.entitlementResolver.resolveEntitlement({
        workspace_reference: workspace.workspace_reference,
        license_reference: license.license_reference,
        capability_reference: request.capability_reference,
      });
      if (
        !entitlement ||
        entitlement.workspace_reference !== workspace.workspace_reference ||
        entitlement.license_reference !== license.license_reference ||
        entitlement.capability_reference !== request.capability_reference ||
        !current(entitlement.status, entitlement.valid_from, entitlement.valid_until, now)
      ) {
        return this.deny(request_id, 'entitlement-evaluation', 'No active entitlement matches this workspace, license, and capability');
      }
      if (
        Object.keys(license.limits ?? {}).length > 0 ||
        Object.keys(entitlement.limits ?? {}).length > 0
      ) {
        return this.deny(request_id, 'quota-evaluation', 'Execution denied because no quota evaluator is configured for limited entitlements');
      }

      const assignment = await this.dependencies.assignmentResolver.resolveAssignment(
        workspace.workspace_reference,
        request.consumer_reference,
      );
      if (
        !assignment ||
        assignment.status !== 'active' ||
        !current(assignment.status, assignment.valid_from, assignment.valid_until, now)
      ) {
        return this.deny(request_id, 'consumer-assignment', 'Consumer is not actively assigned to the workspace');
      }

      const decision: AuthorizationEngineOutput =
        await this.dependencies.authorizationEngine.authorizeCore({
          request,
          identity,
          organization,
          workspace,
          organization_membership: organizationMembership,
          workspace_membership: workspaceMembership,
          license,
          entitlement,
          assignment,
        });
      if (decision.decision !== 'allowed') {
        return this.deny(request_id, 'authorization', decision.reason);
      }

      const executionDecision: ExecutionDecision = {
        request_id,
        decision: 'ALLOW',
        reason: decision.reason,
        policy_reference: decision.policyId,
        decided_at: this.clock().toISOString(),
        execution_context: {
          identity_reference: identity.identity_reference,
          organization_reference: organization.organization_reference,
          workspace_reference: workspace.workspace_reference,
          membership_reference: {
            organization_membership_reference: organizationMembership.membership_reference,
            workspace_membership_reference: workspaceMembership.membership_reference,
          },
          consumer_reference: request.consumer_reference,
          capability_reference: request.capability_reference,
          action: request.action,
          license_reference: license.license_reference,
          entitlement_reference: entitlement.entitlement_reference,
          consumer_assignment_reference: assignment.assignment_reference,
          payload: request.payload,
        },
      };
      const grant = this.dependencies.grantIssuer.issue(executionDecision);
      await this.dependencies.auditSink.record({
        request_id,
        stage: 'execution-grant-prepared',
        decision: 'ALLOW',
        reason: decision.reason,
        occurred_at: this.clock().toISOString(),
      });
      return { decision: 'ALLOW', grant };
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Unknown Core pipeline failure';
      return this.deny(request_id, 'pipeline-error', reason);
    }
  }

  private async deny(
    request_id: string,
    stage: string,
    reason: string,
  ): Promise<CoreExecutionPipelineResult> {
    let finalReason = reason;
    try {
      await this.dependencies.auditSink.record({
        request_id,
        stage,
        decision: 'DENY',
        reason,
        occurred_at: this.clock().toISOString(),
      });
    } catch {
      finalReason += '; denial audit could not be recorded';
    }
    return { decision: 'DENY', grant: null, reason: finalReason };
  }
}

