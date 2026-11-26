/**
 * SessionContext Mapper - Maps SystemContext-inspired data to SessionContext
 * 
 * Principles:
 * - No authentication implementation
 * - No vertical integration
 * - No authorization logic (belongs to Authorization Engine)
 * - Pure mapping between contract types
 * - Version: 0.1.0
 */

import { SessionContext } from './sessioncontext';

/**
 * Parameters for mapping to SessionContext.
 * 
 * This interface represents the data produced by the ContextBuilder
 * (SystemContextBuilder) and needed to construct a SessionContext.
 * 
 * NO contiene lógica de autorización. Solo datos declarativos.
 */
export interface SystemContextMapperParams {
  /** Identity identifier */
  identityId: string;
  /** Tenant identifier */
  tenantId: string;
  /** Context identifier */
  contextId: string;
  /** Consumer identifier (optional) */
  consumerId?: string;
  /** Status of the context */
  status: 'active' | 'inactive' | 'pending';
  /** Creation timestamp */
  createdAt?: string;
}

/**
 * Maps ContextBuilder data to SessionContext.
 * 
 * The ContextBuilder (SystemContextBuilder) produces data matching
 * SystemContextMapperParams. This function maps it to the SessionContext
 * format used by the Runtime and Authorization Engine.
 * 
 * Principios críticos:
 * - NO autoriza. NO toma decisiones ALLOW/DENY. Solo mapea campos.
 * - Decision ALLOW/DENY exclusiva del Authorization Engine (Bloque A3).
 * - No lógica vertical. Datos system-only.
 * - Compatible con A1 (Runtime Identity), A2 (ContextBuilder), A3 (Authorization Engine), A4 (Consumer Registry).
 */
export function mapParamsToSessionContext(
  params: SystemContextMapperParams
): SessionContext {
  const now = params.createdAt || new Date().toISOString();

  // Build identity section
  const identity = {
    userId: params.identityId,
    identityReference: params.identityId,
    identityType: 'system',
    providerReference: 'system',
    status: params.status === 'active' ? 'verified' : 'pending',
    verified: params.status === 'active',
    createdAt: params.createdAt || now,
    updatedAt: params.createdAt || now
  };

  // Build organization section (from tenant)
  const organization = {
    organizationReference: params.tenantId,
    organizationName: params.tenantId,
    organizationStatus: params.status,
    ownerReference: params.identityId
  };

  // Build workspace section (minimal)
  const workspace = {
    workspaceReference: params.contextId || '',
    workspaceName: params.contextId || '',
    workspaceType: 'system',
    workspaceStatus: params.status
  };

  // Build license section (minimal - system only)
  const license = {
    licenseReference: params.contextId || '',
    licenseType: 'system',
    licenseStatus: params.status,
    capabilityReferences: [] // System doesn't implement capability validation in Registry
  };

  // Build capabilities section (declarative only - no authorization)
  const capabilities = {
    declared: [], // SystemContext doesn't declare capabilities
    allowed: [] // Authorization Engine decides allowed capabilities
  };

  // Build membership section (evidence, not authorization)
  const membership = {
    identityReference: params.identityId,
    organizationReference: params.tenantId,
    workspaceReference: params.contextId || '',
    roleReferences: [],
    membershipStatus: params.status
  };

  // Build runtime section
  const runtime = {
    tenant: params.tenantId,
    workspace: params.contextId || '',
    organization: params.tenantId,
    vertical: 'system',
    environment: 'production'
  };

  // Build metadata section
  const metadata = {
    sessionId: params.contextId || '',
    startedAt: params.createdAt || now,
    lastActivityAt: params.createdAt || now,
    landingType: 'system' as const,
    vertical: 'system'
  };

  // Build full SessionContext
  // Authorization is set to UNKNOWN with note that Engine decides
  const sessionContext: SessionContext = {
    identity,
    organization,
    workspace,
    license,
    capabilities,
    membership,
    authorization: {
      decision: 'UNKNOWN',
      issuedAt: now,
      reason: 'Decision by Authorization Engine, not ContextBuilder',
      scopes: [],
      roles: [],
      evidence: {}
    },
    runtime,
    metadata,
    pipelineTrail: undefined
  };

  return sessionContext;
}