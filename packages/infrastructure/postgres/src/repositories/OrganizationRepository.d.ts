import { PoolClient } from 'pg';
import { BaseRepository } from './base';
export interface OrganizationRecord {
    id: string;
    organization_reference: string;
    name: string;
    status: string;
    owner_reference: string;
    created_at: Date;
    updated_at: Date;
}
export interface OrganizationRepositoryAdapter {
    findById(id: string): Promise<OrganizationRecord | null>;
    findByReference(reference: string): Promise<OrganizationRecord | null>;
    findByOwner(ownerReference: string): Promise<OrganizationRecord[]>;
    insert(record: Omit<OrganizationRecord, 'id' | 'created_at' | 'updated_at'>): Promise<OrganizationRecord>;
    updateStatus(id: string, status: string): Promise<void>;
    exists(id: string): Promise<boolean>;
    existsByReference(reference: string): Promise<boolean>;
}
export declare class OrganizationRepository extends BaseRepository implements OrganizationRepositoryAdapter {
    private readonly client;
    constructor(client: PoolClient);
    findById(id: string): Promise<OrganizationRecord | null>;
    findByReference(reference: string): Promise<OrganizationRecord | null>;
    findByOwner(ownerReference: string): Promise<OrganizationRecord[]>;
    insert(record: Omit<OrganizationRecord, 'id' | 'created_at' | 'updated_at'>): Promise<OrganizationRecord>;
    updateStatus(id: string, status: string): Promise<void>;
    exists(id: string): Promise<boolean>;
    existsByReference(reference: string): Promise<boolean>;
    private mapRow;
}
