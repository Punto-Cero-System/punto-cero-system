import { PoolClient } from 'pg';
import { BaseRepository } from './base';
export interface EntitlementRecord {
    id: string;
    entitlement_reference: string;
    workspace_reference: string;
    capability_reference: string;
    license_reference: string;
    limits: Record<string, number>;
    status: string;
    valid_from: Date | null;
    valid_until: Date | null;
    created_at: Date;
    updated_at: Date;
}
export interface EntitlementRepositoryAdapter {
    findById(id: string): Promise<EntitlementRecord | null>;
    findByReference(reference: string): Promise<EntitlementRecord | null>;
    findByWorkspaceAndCapability(workspaceReference: string, capabilityReference: string): Promise<EntitlementRecord[]>;
    insert(record: Omit<EntitlementRecord, 'id' | 'created_at' | 'updated_at'>): Promise<EntitlementRecord>;
    updateStatus(id: string, status: string): Promise<void>;
    exists(id: string): Promise<boolean>;
    existsByReference(reference: string): Promise<boolean>;
}
export declare class EntitlementRepository extends BaseRepository implements EntitlementRepositoryAdapter {
    private readonly client;
    constructor(client: PoolClient);
    findById(id: string): Promise<EntitlementRecord | null>;
    findByReference(reference: string): Promise<EntitlementRecord | null>;
    findByWorkspaceAndCapability(workspaceReference: string, capabilityReference: string): Promise<EntitlementRecord[]>;
    insert(record: Omit<EntitlementRecord, 'id' | 'created_at' | 'updated_at'>): Promise<EntitlementRecord>;
    updateStatus(id: string, status: string): Promise<void>;
    exists(id: string): Promise<boolean>;
    existsByReference(reference: string): Promise<boolean>;
    private mapRow;
}
