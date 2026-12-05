/**
 * Punto Cero System - Public Contracts
 * Contratos públicos base para comunicación System ↔ Core L1 ↔ Verticales L2
 *
 * @version 0.1.0
 */

// ============================================================
// CONTRATOS BASE - Consumer
// ============================================================

/**
 * Representa un consumidor L2.
 */
export interface Consumer {
  name: string
  type: string
  version: string
  status: 'active' | 'inactive' | 'pending' | 'deprecated'
}

// ============================================================
// CONTRATOS BASE - Context
// ============================================================

/**
 * Representa contexto universal.
 */
export interface Context {
  userId: string
  organizationId: string
  workspace: string
  license: 'open' | 'pro' | 'enterprise' | 'custom'
}

// ============================================================
// CONTRATOS BASE - Capability
// ============================================================

/**
 * Representa una capacidad disponible.
 */
export interface Capability {
  name: string
  identification: string
  version: string
  available: boolean
}

// ============================================================
// CONTRATOS BASE - Contract Metadata
// ============================================================

/**
 * Metadatos del contrato.
 */
export interface ContractMetadata {
  version: string
  backwardCompatible: boolean
  status: 'draft' | 'approved' | 'deprecated' | 'superseded'
}

// ============================================================
// CONTRATOS BASE - Workspace
// ============================================================

/**
 * Información del workspace.
 */
export interface Workspace {
  name: string
  id: string
  type: 'development' | 'production' | 'staging' | 'testing'
  active: boolean
}

// ============================================================
// CONTRATOS BASE - Core Contract Reference
// ============================================================

/**
 * Referencia a contratos del Core L1.
 * Mantiene separación entre System y Core.
 */
export interface CoreContractReference {
  coreId: string
  coreVersion: string
  entryPoint: string
  relationshipStatus: 'connected' | 'disconnected' | 'pending'
}

// ============================================================
// INTERFACES PÚBLICAS COMPOSITAS
// ============================================================

/**
 * Contrato completo de consumidor L2.
 * Combina estructura base con metadatos.
 */
export type ConsumerContract = Consumer & ContractMetadata

/**
 * Contrato completo de contexto.
 * Combina estructura de contexto con metadatos.
 */
export type ContextContract = Context & ContractMetadata

/**
 * Contrato completo de capacidad.
 * Combina definición de capacidad con metadatos.
 */
export type CapabilityContract = Capability & ContractMetadata

/**
 * Contrato de workspace con metadatos.
 */
export type WorkspaceContract = Workspace & ContractMetadata

/**
 * Referencia a contrato Core para consumo System.
 */
export type CoreContractReferenceType = CoreContractReference & ContractMetadata

// ============================================================
// CONSTANTES
// ============================================================

export const VERSION = '0.1.0'

export const DEFAULT_STATUS = 'draft' as const

export const CONSUMER_TYPES = [
  'legal',
  'medical',
  'business',
  'partner',
  'integrator',
] as const

export const CONTRACT_STATUSES = [
  'draft',
  'approved',
  'deprecated',
  'superseded',
] as const
