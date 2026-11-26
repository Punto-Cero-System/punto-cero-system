// @fileoverview PostgreSQL repository for Audit Event entities.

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

export class AuditRepository extends BaseRepository implements AuditRepositoryAdapter {
  private readonly client: PoolClient;

  constructor(client: PoolClient) {
    super();
    this.client = client;
  }

  async insert(event: Omit<AuditEventRecord, 'id'>): Promise<AuditEventRecord> {
    const result = await this.client.query(
      `INSERT INTO audit_events (event_id, event_type, aggregate_type, aggregate_id,
                user_id_core, organization_id, tenant_id, vertical_id, timestamp,
                source, version, metadata, correlation_id, request_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       RETURNING id, event_id, event_type, aggregate_type, aggregate_id,
                 user_id_core, organization_id, tenant_id, vertical_id, timestamp,
                 source, version, metadata, correlation_id, request_id`,
      [
        event.event_id,
        event.event_type,
        event.aggregate_type,
        event.aggregate_id,
        event.user_id_core,
        event.organization_id,
        event.tenant_id,
        event.vertical_id,
        event.timestamp,
        event.source,
        event.version,
        event.metadata,
        event.correlation_id,
        event.request_id,
      ]
    );
    return this.mapRow(result.rows[0]);
  }

  async query(filters: {
    eventType?: string;
    userIdCore?: string;
    organizationId?: string;
    limit?: number;
  }): Promise<AuditEventRecord[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filters.eventType) {
      conditions.push(`event_type = $${paramIndex++}`);
      params.push(filters.eventType);
    }
    if (filters.userIdCore) {
      conditions.push(`user_id_core = $${paramIndex++}`);
      params.push(filters.userIdCore);
    }
    if (filters.organizationId) {
      conditions.push(`organization_id = $${paramIndex++}`);
      params.push(filters.organizationId);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const limitClause = filters.limit ? `LIMIT $${paramIndex++}` : '';
    if (filters.limit) params.push(filters.limit);

    const result = await this.client.query(
      `SELECT id, event_id, event_type, aggregate_type, aggregate_id,
              user_id_core, organization_id, tenant_id, vertical_id, timestamp,
              source, version, metadata, correlation_id, request_id
       FROM audit_events
       ${whereClause}
       ORDER BY timestamp DESC
       ${limitClause}`,
      params
    );
    return result.rows.map((row) => this.mapRow(row));
  }

  private mapRow(row: any): AuditEventRecord {
    return {
      id: row.id,
      event_id: row.event_id,
      event_type: row.event_type,
      aggregate_type: row.aggregate_type,
      aggregate_id: row.aggregate_id,
      user_id_core: row.user_id_core,
      organization_id: row.organization_id,
      tenant_id: row.tenant_id,
      vertical_id: row.vertical_id,
      timestamp: row.timestamp,
      source: row.source,
      version: row.version,
      metadata: row.metadata ?? {},
      correlation_id: row.correlation_id,
      request_id: row.request_id,
    };
  }
}
