import { PoolClient } from 'pg';
import { BaseRepository } from './base';
export interface GrantRecord {
    id: string;
    grant_id: string;
    consumer_reference: string;
    decision: string;
    policy_id: string | null;
    created_at: Date;
}
export interface GrantRepositoryAdapter {
    findById(id: string): Promise<GrantRecord | null>;
    findByGrantId(grantId: string): Promise<GrantRecord | null>;
    insert(record: Omit<GrantRecord, 'id' | 'created_at'>): Promise<GrantRecord>;
    exists(id: string): Promise<boolean>;
}
export declare class GrantRepository extends BaseRepository implements GrantRepositoryAdapter {
    private readonly client;
    constructor(client: PoolClient);
    findById(id: string): Promise<GrantRecord | null>;
    findByGrantId(grantId: string): Promise<GrantRecord | null>;
    insert(record: Omit<GrantRecord, 'id' | 'created_at'>): Promise<GrantRecord>;
    exists(id: string): Promise<boolean>;
    private mapRow;
}
