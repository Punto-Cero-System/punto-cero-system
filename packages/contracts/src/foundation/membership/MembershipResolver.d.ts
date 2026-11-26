import type { Membership } from './Membership';
export interface MembershipResolutionInput {
    identity_reference: string;
    organization_reference: string;
    workspace_reference: string;
}
export interface MembershipResolver {
    resolveMemberships(input: MembershipResolutionInput): Promise<readonly Membership[]>;
}
