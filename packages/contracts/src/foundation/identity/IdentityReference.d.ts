export type IdentityStatus = 'active' | 'inactive' | 'suspended' | 'revoked';
export interface IdentityReference {
    identity_reference: string;
    status: IdentityStatus;
    provider_reference: string;
}
