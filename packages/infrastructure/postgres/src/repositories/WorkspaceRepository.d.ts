import { PoolClient } from 'pg';
import { BaseRepository } from './base';
export interface WorkspaceRecord {
    id: string;
    workspace_reference: string;
    organization_reference: string;
    name: string;
    status: string;
    vertical: string;
    created_at: Date;
    updated_at: Date;
}
export interface WorkspaceRepositoryAdapter {
    findById(id: string): Promise<WorkspaceRecord | null>;
    findByReference(reference: string): Promise<WorkspaceRecord | null>;
    findByOrganization(organizationReference: string): Promise<WorkspaceRecord[]>;
    insert(record: Omit<WorkspaceRecord, 'id' | 'created_at' | 'updated_at'>): Promise<WorkspaceRecord>;
    updateStatus(id: string, status: string): Promise<void>;
    exists(id: string): Promise<boolean>;
    existsByReference(reference: string): Promise<boolean>;
}
export declare class WorkspaceRepository extends BaseRepository implements WorkspaceRepositoryAdapter {
    private readonly client;
    constructor(client: PoolClient);
    findById(id: string): Promise<WorkspaceRecord | null>;
    findByReference(reference: string): Promise<WorkspaceRecord | null>;
    findByOrganization(organizationReference: string): Promise<WorkspaceRecord[]>;
    insert(record: Omit<WorkspaceRecord, 'id' | 'created_at' | 'updated_at'>): Promise<WorkspaceRecord>;
    updateStatus(id: string, status: string): Promise<void>;
    exists(id: string): Promise<boolean>;
    existsByReference(reference: string): Promise<boolean>;
    private mapRow;
}
