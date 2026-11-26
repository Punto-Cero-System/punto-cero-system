import type { OrganizationReference } from './OrganizationReference';
export interface OrganizationProvider {
    getOrganization(organization_reference: string): Promise<OrganizationReference | null>;
}
