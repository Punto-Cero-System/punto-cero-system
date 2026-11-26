import type { ExecutionGrantMembershipReference } from './ExecutionGrant';
export type ExecutionDecisionOutcome = 'ALLOW' | 'DENY';
/** Resolved Core evidence that may be copied into a grant after ALLOW. */
export interface ExecutionDecisionContext {
    identity_reference: string;
    organization_reference: string;
    workspace_reference: string;
    membership_reference: ExecutionGrantMembershipReference;
    consumer_reference: string;
    capability_reference: string;
    action: string;
    license_reference: string;
    entitlement_reference: string;
    consumer_assignment_reference: string;
    payload: Readonly<Record<string, unknown>>;
}
export interface ExecutionDecision {
    request_id: string;
    decision: ExecutionDecisionOutcome;
    reason: string;
    policy_reference?: string;
    decided_at?: string;
    execution_context?: ExecutionDecisionContext;
}
