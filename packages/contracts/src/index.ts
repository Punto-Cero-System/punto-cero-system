/**
 * Punto Cero System - Public Contracts
 * Contratos públicos base para comunicación System, Core y consumidores.
 *
 * @version 0.1.0
 */

export interface Consumer {
  name: string;
  type: string;
  version: string;
  status: 'active' | 'inactive' | 'pending' | 'deprecated';
}

export interface Context {
  userId: string;
  organizationId: string;
  workspace: string;
  license: 'open' | 'pro' | 'enterprise' | 'custom';
}

export interface Capability {
  name: string;
  identification: string;
  version: string;
  available: boolean;
}

export interface ContractMetadata {
  version: string;
  backwardCompatible: boolean;
  status: 'draft' | 'approved' | 'deprecated' | 'superseded';
}

export interface Workspace {
  name: string;
  id: string;
  type: 'development' | 'production' | 'staging' | 'testing';
  active: boolean;
}

export interface CoreContractReference {
  coreId: string;
  coreVersion: string;
  entryPoint: string;
  relationshipStatus: 'connected' | 'disconnected' | 'pending';
}

export type ConsumerContract = Consumer & ContractMetadata;
export type ContextContract = Context & ContractMetadata;
export type CapabilityContract = Capability & ContractMetadata;
export type WorkspaceContract = Workspace & ContractMetadata;
export type CoreContractReferenceType = CoreContractReference & ContractMetadata;

export const VERSION = '0.1.0';

export const DEFAULT_STATUS = 'draft' as const;

export const CONSUMER_TYPES = [
  'legal',
  'medical',
  'business',
  'partner',
  'integrator',
] as const;

export const CONTRACT_STATUSES = [
  'draft',
  'approved',
  'deprecated',
  'superseded',
] as const;

export * from './foundation';
