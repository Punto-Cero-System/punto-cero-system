export type EntitlementStatus = 'active' | 'inactive' | 'revoked' | 'expired';
export interface Entitlement {
    entitlement_reference: string;
    workspace_reference: string;
    capability_reference: string;
    license_reference: string;
    limits: Readonly<Record<string, number>>;
    status: EntitlementStatus;
    valid_from?: string;
    valid_until?: string;
}
