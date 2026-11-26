// @fileoverview Repository exports for PostgreSQL infrastructure.

export { BaseRepository } from './base';
export { IdentityRepository, type IdentityRepositoryAdapter, type IdentityRecord, type IdentityProviderLink, type IdentityMapping } from './IdentityRepository';
export { OrganizationRepository, type OrganizationRepositoryAdapter, type OrganizationRecord } from './OrganizationRepository';
export { WorkspaceRepository, type WorkspaceRepositoryAdapter, type WorkspaceRecord } from './WorkspaceRepository';
export { MembershipRepository, type MembershipRepositoryAdapter, type MembershipRecord } from './MembershipRepository';
export { LicenseRepository, type LicenseRepositoryAdapter, type LicenseRecord } from './LicenseRepository';
export { EntitlementRepository, type EntitlementRepositoryAdapter, type EntitlementRecord } from './EntitlementRepository';
export { ConsumerRepository, type ConsumerRepositoryAdapter, type ConsumerRecord } from './ConsumerRepository';
export { GrantRepository, type GrantRepositoryAdapter, type GrantRecord } from './GrantRepository';
export { AuditRepository, type AuditRepositoryAdapter, type AuditEventRecord } from './AuditRepository';
