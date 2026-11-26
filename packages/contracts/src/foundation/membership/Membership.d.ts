export type MembershipStatus = 'pending' | 'active' | 'suspended' | 'revoked' | 'expired';
interface MembershipBase {
    membership_reference: string;
    identity_reference: string;
    organization_reference: string;
    role_references: readonly string[];
    status: MembershipStatus;
    valid_from?: string;
    valid_until?: string;
}
export type Membership = (MembershipBase & {
    scope: 'organization';
    workspace_reference?: never;
}) | (MembershipBase & {
    scope: 'workspace';
    workspace_reference: string;
});
export {};
