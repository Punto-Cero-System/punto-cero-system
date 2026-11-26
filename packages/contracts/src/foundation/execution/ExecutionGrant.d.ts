export interface ExecutionGrantSignatureV2 {
    algorithm: string;
    key_id: string;
    signature: string;
    signed_payload_hash: string;
}
export interface ExecutionGrantSignatureV3 {
    algorithm: string;
    key_id: string;
    signature: string;
    payload_hash: string;
    issued_at: string;
}
/** Metadata v1; version identifies the registered key version. */
export interface ExecutionGrantSignature extends ExecutionGrantSignatureV3 {
    version: string;
}
export interface ExecutionGrantMembershipReference {
    organization_membership_reference: string;
    workspace_membership_reference: string;
}
export interface ExecutionGrantV1 {
    grant_id: string;
    request_id: string;
    identity_reference: string;
    organization_reference: string;
    workspace_reference: string;
    consumer_reference: string;
    capability_reference: string;
    action: string;
    license_reference: string;
    entitlement_reference: string;
    organization_membership_reference: string;
    workspace_membership_reference: string;
    consumer_assignment_reference: string;
    policy_reference: string;
    decision: 'ALLOW';
    issued_by: 'system_core';
    issuer?: string;
    audience?: string;
    issued_at: string;
    expires_at: string;
    version: '1';
    payload_binding?: Readonly<Record<string, unknown>>;
}
export interface ExecutionGrantV2 {
    grant_id: string;
    request_id: string;
    version: '2';
    issuer: 'system_core';
    audience: string;
    decision: 'ALLOW';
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
    policy_reference: string;
    payload_binding: Readonly<Record<string, unknown>>;
    issued_at: string;
    expires_at: string;
    signature: {
        algorithm: string;
        key_id: string;
        signature: string;
        signed_payload_hash: string;
    } | null;
}
export interface ExecutionGrantV3 {
    grant_id: string;
    request_id: string;
    version: '3';
    issuer: 'system_core';
    audience: string;
    decision: 'ALLOW';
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
    policy_reference: string;
    payload_binding: Readonly<Record<string, unknown>>;
    issued_at: string;
    expires_at: string;
    signature: ExecutionGrantSignatureV3 | null;
}
/** Signed, nonce-bound grant used by the local trust infrastructure. */
export interface ExecutionGrantV4 {
    grant_id: string;
    nonce: string;
    request_id: string;
    version: '4';
    issuer: 'system_core';
    audience: string;
    decision: 'ALLOW';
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
    policy_reference: string;
    payload_binding: Readonly<Record<string, unknown>>;
    issued_at: string;
    expires_at: string;
    signature: ExecutionGrantSignature;
}
export type ExecutionGrant = ExecutionGrantV1 | ExecutionGrantV2 | ExecutionGrantV3 | ExecutionGrantV4;
