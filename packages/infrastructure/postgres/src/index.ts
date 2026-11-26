// @fileoverview PostgreSQL infrastructure package entry point.
// Exports connection management, configuration, and repositories.

export { getPool, closePool, acquireClient, query, transaction } from './connection';
export { loadPostgresConfig, loadPostgresPoolConfig } from './config';

export {
  BaseRepository,
  IdentityRepository,
  type IdentityRepositoryAdapter,
  type IdentityRecord,
  type IdentityProviderLink,
  type IdentityMapping,
  OrganizationRepository,
  type OrganizationRepositoryAdapter,
  type OrganizationRecord,
  WorkspaceRepository,
  type WorkspaceRepositoryAdapter,
  type WorkspaceRecord,
  MembershipRepository,
  type MembershipRepositoryAdapter,
  type MembershipRecord,
  LicenseRepository,
  type LicenseRepositoryAdapter,
  type LicenseRecord,
  EntitlementRepository,
  type EntitlementRepositoryAdapter,
  type EntitlementRecord,
  ConsumerRepository,
  type ConsumerRepositoryAdapter,
  type ConsumerRecord,
  GrantRepository,
  type GrantRepositoryAdapter,
  type GrantRecord,
  AuditRepository,
  type AuditRepositoryAdapter,
  type AuditEventRecord,
} from './repositories';
