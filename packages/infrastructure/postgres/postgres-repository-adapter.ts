// PostgreSQL Repository Adapter
// FASE 16 BLOQUE 1 - Production Foundation Infrastructure
// Horizontal (no vertical logic): Legal, Medical, Business, One

// Identity Repository Adapter
export interface IdentityRepositoryAdapter {
  findById(id: string): any | null;
  exists(id: string): boolean;
}

// Organization Repository Adapter
export interface OrganizationRepositoryAdapter {
  findById(id: string): any | null;
  findByOrganization(orgId: string): any[];
  exists(id: string): boolean;
}

// Workspace Repository Adapter
export interface WorkspaceRepositoryAdapter {
  findById(id: string): any | null;
  findByOrganization(orgId: string): any[];
  exists(id: string): boolean;
}

// Membership Repository Adapter
export interface MembershipRepositoryAdapter {
  findMembership(identityId: string, orgId: string): any | null;
  listByIdentity(identityId: string): any[];
  exists(identityId: string, orgId: string): boolean;
}

// License Repository Adapter
export interface LicenseRepositoryAdapter {
  findLicense(licenseRef: string): any | null;
  findByOrganization(orgRef: string): any[];
  findByCapability(cap: string): any[];
  exists(licenseRef: string): boolean;
}

// Entitlement Repository Adapter
export interface EntitlementRepositoryAdapter {
  findEntitlement(workspaceRef: string, capRef: string, licRef: string): any | null;
  listCapabilities(licenseRef: string): string[];
  exists(workspaceRef: string, capRef: string, licRef: string): boolean;
}

// Consumer Repository Adapter
export interface ConsumerRepositoryAdapter {
  register(consumer: any): boolean;
  find(id: string): any;
  list(): any[];
  exists(id: string): boolean;
}

// Grant Repository Adapter
export interface GrantRepositoryAdapter {
  save(grant: any): boolean;
  find(id: string): any;
  list(): any[];
}

// Audit Repository Adapter
export interface AuditRepositoryAdapter {
  append(event: any): boolean;
  query(filters: any): any[];
}