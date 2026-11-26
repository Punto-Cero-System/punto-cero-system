import { PoolClient } from 'pg';
import { BaseRepository } from './base';
export interface AuditEventRecord {
    id: string;
    event_id: string;
    event_type: string;
    aggregate_type: string;
    aggregate_id: string;
    user_id_core: string | null;
    organization_id: string | null;
    tenant_id: string | null;
    vertical_id: string | null;
    timestamp: Date;
    source: string;
    version: number;
    metadata: Record<string, any>;
    correlation_id: string | null;
    request_id: string | null;
}
export interface AuditRepositoryAdapter {
    insert(event: Omit<AuditEventRecord, 'id'>): Promise<AuditEventRecord>;
    query(filters: {
        eventType?: string;
        userIdCore?: string;
        organizationId?: string;
        limit?: number;
    }): Promise<AuditEventRecord[]>;
}
export declare class AuditRepository extends BaseRepository implements AuditRepositoryAdapter {
    private readonly client;
    constructor(client: PoolClient);
    insert(event: Omit<AuditEventRecord, 'id'>): Promise<AuditEventRecord>;
    query(filters: {
        eventType?: string;
        userIdCore?: string;
        organizationId?: string;
        limit?: number;
    }): Promise<AuditEventRecord[]>;
    private mapRow;
}
