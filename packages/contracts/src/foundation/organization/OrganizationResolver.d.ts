import type { OrganizationReference } from './OrganizationReference';
export interface OrganizationResolver {
    resolveOrganization(organization_reference: string): Promise<OrganizationReference | null>;
}
