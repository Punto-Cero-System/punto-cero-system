/**
 * @fileoverview Universal Context Model for Punto Cero System
 *
 * Neutral, universal context received by consumers (including Punto Cero One)
 * before any execution. Contains only structural references, no business data,
 * no authentication state, no persistence.
 *
 * @version 0.1.0
 * @status Foundation
 */

import { ContextIdentity } from './ContextIdentity';
import { IdentityUniversal } from './Identity';
import { OrganizationContext } from './OrganizationContext';
import { WorkspaceContext } from './WorkspaceContext';
import { TenantUniversal } from './Tenant';
import { LicenseContext } from './LicenseContext';

export interface UniversalContext {
  /** Identity reference (who is interacting). */
  identity: ContextIdentity | IdentityUniversal;
  /** Organization reference. */
  organization: OrganizationContext;
  /** Workspace reference. */
  workspace: WorkspaceContext;
  /** Tenant reference. */
  tenant: TenantUniversal | string;
  /** License reference. */
  license: LicenseContext;
  /** Execution environment. */
  environment: string;
  /** Consumer identifier. */
  consumer: string;
  /** Vertical identifier (neutral, no business logic). */
  vertical: string;
  /** Declared capabilities (references only). */
  capabilities: string[];
}

export type OneContext = UniversalContext;

export function createUniversalContext(options: {
  identity: ContextIdentity | IdentityUniversal;
  organization: OrganizationContext;
  workspace: WorkspaceContext;
  tenant: TenantUniversal | string;
  license: LicenseContext;
  environment: string;
  consumer: string;
  vertical: string;
  capabilities?: string[];
}): UniversalContext {
  if (!options.identity) throw new Error('identity is required');
  if (!options.organization) throw new Error('organization is required');
  if (!options.workspace) throw new Error('workspace is required');
  if (!options.tenant) throw new Error('tenant is required');
  if (!options.license) throw new Error('license is required');
  if (!options.environment || options.environment.trim() === '') throw new Error('environment is required');
  if (!options.consumer || options.consumer.trim() === '') throw new Error('consumer is required');
  if (!options.vertical || options.vertical.trim() === '') throw new Error('vertical is required');

  return {
    identity: options.identity,
    organization: options.organization,
    workspace: options.workspace,
    tenant: options.tenant,
    license: options.license,
    environment: options.environment,
    consumer: options.consumer,
    vertical: options.vertical,
    capabilities: options.capabilities ?? [],
  };
}