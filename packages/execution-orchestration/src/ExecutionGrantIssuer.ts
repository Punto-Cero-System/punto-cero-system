import type {
  ConsumerAssignment,
  Entitlement,
  ExecutionGrantV1,
  ExecutionRequest,
  LicenseReference,
  Membership,
} from '../../contracts/src';
import type { AuthorizationEngineOutput } from '../../consumer-registry/src/authorization/AuthorizationEngine';

function snapshotPayload(
  payload: Readonly<Record<string, unknown>>,
): Readonly<Record<string, unknown>> {
  let serialized: string | undefined;
  try {
    serialized = JSON.stringify(payload);
  } catch {
    throw new Error('Execution grant payload must be JSON serializable');
  }
  if (serialized === undefined) {
    throw new Error('Execution grant payload must be JSON serializable');
  }
  return JSON.parse(serialized) as Readonly<Record<string, unknown>>;
}

/** Creates an unsigned Core grant DTO after an ALLOW decision. */
export class ExecutionGrantIssuer {
  constructor(
    private readonly ttlMilliseconds: number,
    private readonly clock: () => Date = () => new Date(),
    private readonly runtimeAudience?: string,
  ) {
    if (!Number.isFinite(ttlMilliseconds) || ttlMilliseconds <= 0) {
      throw new Error('Execution grant TTL must be a positive finite duration');
    }
    if (runtimeAudience !== undefined && runtimeAudience.trim().length === 0) {
      throw new Error('Runtime audience cannot be empty');
    }
  }

  issue(
    request: ExecutionRequest,
    evidence: {
      license: LicenseReference;
      entitlement: Entitlement;
      organization_membership: Membership;
      workspace_membership: Membership;
      assignment: ConsumerAssignment;
    },
    decision: AuthorizationEngineOutput,
  ): ExecutionGrantV1 {
    if (
      decision.decision !== 'allowed' ||
      !decision.policyId ||
      !decision.organizationMembershipReference ||
      !decision.workspaceMembershipReference
    ) {
      throw new Error('An ALLOW decision with policy and membership evidence is required');
    }
    const issued = this.clock();
    const expires = new Date(issued.getTime() + this.ttlMilliseconds);
    if (!Number.isFinite(issued.getTime()) || !Number.isFinite(expires.getTime())) {
      throw new Error('Grant issue or expiration time is invalid');
    }
    return {
      grant_id: 'grant:' + request.request_id,
      request_id: request.request_id,
      identity_reference: request.identity_reference,
      organization_reference: request.organization_reference,
      workspace_reference: request.workspace_reference,
      consumer_reference: request.consumer_reference,
      capability_reference: request.capability_reference,
      action: request.action,
      license_reference: evidence.license.license_reference,
      entitlement_reference: evidence.entitlement.entitlement_reference,
      organization_membership_reference: evidence.organization_membership.membership_reference,
      workspace_membership_reference: evidence.workspace_membership.membership_reference,
      consumer_assignment_reference: evidence.assignment.assignment_reference,
      policy_reference: decision.policyId,
      decision: 'ALLOW',
      issued_by: 'system_core',
      issuer: 'system_core',
      ...(this.runtimeAudience ? { audience: this.runtimeAudience } : {}),
      issued_at: issued.toISOString(),
      expires_at: expires.toISOString(),
      version: '1',
      payload_binding: snapshotPayload(request.payload),
    };
  }
}