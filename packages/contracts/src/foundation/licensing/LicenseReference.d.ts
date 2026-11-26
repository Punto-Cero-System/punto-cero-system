export type LicenseStatus = 'active' | 'trial' | 'suspended' | 'expired' | 'revoked';
export interface LicenseReference {
    license_reference: string;
    organization_reference: string;
    status: LicenseStatus;
    capability_references: readonly string[];
    limits?: Readonly<Record<string, number>>;
    valid_from?: string;
    valid_until?: string;
}
