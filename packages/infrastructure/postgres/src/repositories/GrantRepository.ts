// @fileoverview PostgreSQL repository for Grant entities.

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

export class GrantRepository extends BaseRepository implements GrantRepositoryAdapter {
  private readonly client: PoolClient;

  constructor(client: PoolClient) {
    super();
    this.client = client;
  }

  async findById(id: string): Promise<GrantRecord | null> {
    const result = await this.client.query(
      `SELECT id, grant_id, consumer_reference, decision, policy_id, created_at
       FROM grants WHERE id = $1`,
      [id]
    );
    return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
  }

  async findByGrantId(grantId: string): Promise<GrantRecord | null> {
    const result = await this.client.query(
      `SELECT id, grant_id, consumer_reference, decision, policy_id, created_at
       FROM grants WHERE grant_id = $1`,
      [grantId]
    );
    return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
  }

  async insert(record: Omit<GrantRecord, 'id' | 'created_at'>): Promise<GrantRecord> {
    const result = await this.client.query(
      `INSERT INTO grants (grant_id, consumer_reference, decision, policy_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, grant_id, consumer_reference, decision, policy_id, created_at`,
      [record.grant_id, record.consumer_reference, record.decision, record.policy_id]
    );
    return this.mapRow(result.rows[0]);
  }

  async exists(id: string): Promise<boolean> {
    const result = await this.client.query(`SELECT 1 FROM grants WHERE id = $1`, [id]);
    return result.rows.length > 0;
  }

  private mapRow(row: any): GrantRecord {
    return {
      id: row.id,
      grant_id: row.grant_id,
      consumer_reference: row.consumer_reference,
      decision: row.decision,
      policy_id: row.policy_id,
      created_at: row.created_at,
    };
  }
}
