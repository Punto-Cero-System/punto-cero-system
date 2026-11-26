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
export declare const VERSION = "0.1.0";
export declare const DEFAULT_STATUS: 'draft';
export declare const CONSUMER_TYPES: readonly ['legal', 'medical', 'business', 'partner', 'integrator'];
export declare const CONTRACT_STATUSES: readonly ['draft', 'approved', 'deprecated', 'superseded'];
export * from './foundation';
