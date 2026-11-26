export type OrganizationStatus = 'active' | 'inactive' | 'suspended' | 'closed';
export interface OrganizationReference {
    organization_reference: string;
    status: OrganizationStatus;
    owner_reference: string;
}
