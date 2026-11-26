/**
 * Runtime Contracts — Shared neutral contract layer (BLOQUE 9A.2).
 *
 * TypeScript interfaces neutrales compartidas entre System Runtime (Python)
 * y Universal Consumer Adapter (TypeScript). Sin logica de negocio, sin
 * verticales, sin dependencias de implementacion.
 */

// -- Constantes de separacion arquitectonica -----------------------------

export const CORE_RUNTIME_CONTRACTS_TYPES = [
  'RuntimeRequest',
  'RuntimeResponse',
  'RuntimeIdentity',
  'RuntimeContext',
  'RuntimeAuthorization',
  'RuntimeCapability',
  'RuntimeAudit',
  'RuntimeNotification',
  'RuntimeExecution',
] as const;

export const SYSTEM_RUNTIME_CONTRACTS_TYPES = [
  'workspace_contract',
  'tenant_contract',
  'organization_contract',
  'consumer_contract',
] as const;

export const VERTICAL_RUNTIME_CONTRACTS_TYPES = [
  'legal_contract',
  'medical_contract',
  'business_contract',
  'one_contract',
] as const;

export const CONTRACT_VERSION = '1.0.0';

// -- Enums neutrales ----------------------------------------------------

export type IdentityState = 'active' | 'inactive' | 'unknown';
export type ExecutionStage = 'received' | 'validating' | 'executing' | 'completed' | 'failed';
export type ExecutionStatus = 'success' | 'rejected' | 'error';
export type AuthorizationDecision = 'ALLOW' | 'DENY' | 'UNKNOWN';
export type ConsumerType = 'legal' | 'medical' | 'business' | 'one' | 'system-ai';
export type CapabilityState = 'resolved' | 'unknown' | 'unavailable' | 'indeterminate' | 'invalid';
export type AdmissionOutcome = 'admitted' | 'rejected';

// -- Modelos neutrales --------------------------------------------------

export interface RuntimeIdentity {
  contract_version: string;
  identity_reference: string;
  identity_state: IdentityState;
  verified: boolean;
}

export interface RuntimeContext {
  contract_version: string;
  tenant: string;
  workspace: string;
  organization: string;
  vertical: string;
  environment: string;
}

export interface RuntimeAuthorization {
  contract_version: string;
  decision: AuthorizationDecision;
  scopes: string[];
  roles: string[];
  enforced: boolean;
}

export interface RuntimeCapability {
  contract_version: string;
  capability_reference: string;
  state: CapabilityState;
  allowed: boolean;
}

export interface RuntimeAudit {
  contract_version: string;
  event_reference: string;
  state: string;
  evidence?: Record<string, unknown> | null;
}

export interface RuntimeNotification {
  contract_version: string;
  notification_reference: string;
  state: string;
}

export interface RuntimeExecution {
  contract_version: string;
  execution_reference: string;
  stage: ExecutionStage;
  status: ExecutionStatus;
}

export interface RuntimeRequest {
  contract_version: string;
  request_id: string;
  consumer_id: string;
  consumer_type: ConsumerType;
  identity_reference: string;
  organization_reference?: string;
  workspace_reference?: string;
  capability_reference: string;
  action: string;
  payload: Record<string, unknown>;
  execution_grant?: Record<string, unknown> | null;
  timestamp: string;
}

export interface RuntimeResponse {
  contract_version: string;
  execution_id: string;
  success: boolean;
  execution_state: string;
  identity?: RuntimeIdentity | null;
  context?: RuntimeContext | null;
  authorization?: RuntimeAuthorization | null;
  capability?: RuntimeCapability | null;
  audit?: RuntimeAudit | null;
  notification?: RuntimeNotification | null;
  error?: string | null;
}

export const __all__ = [
  'RuntimeIdentity',
  'RuntimeContext',
  'RuntimeAuthorization',
  'RuntimeCapability',
  'RuntimeAudit',
  'RuntimeNotification',
  'RuntimeExecution',
  'RuntimeRequest',
  'RuntimeResponse',
  'IdentityState',
  'ExecutionStage',
  'ExecutionStatus',
  'AuthorizationDecision',
  'ConsumerType',
  'CapabilityState',
  'AdmissionOutcome',
  'CONTRACT_VERSION',
  'CORE_RUNTIME_CONTRACTS_TYPES',
  'SYSTEM_RUNTIME_CONTRACTS_TYPES',
  'VERTICAL_RUNTIME_CONTRACTS_TYPES',
];
