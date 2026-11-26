// @fileoverview PostgreSQL repository for Workspace entities.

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

export class WorkspaceRepository extends BaseRepository implements WorkspaceRepositoryAdapter {
  private readonly client: PoolClient;

  constructor(client: PoolClient) {
    super();
    this.client = client;
  }

  async findById(id: string): Promise<WorkspaceRecord | null> {
    const result = await this.client.query(
      `SELECT id, workspace_reference, organization_reference, name, status, vertical, created_at, updated_at
       FROM workspaces WHERE id = $1`,
      [id]
    );
    return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
  }

  async findByReference(reference: string): Promise<WorkspaceRecord | null> {
    const result = await this.client.query(
      `SELECT id, workspace_reference, organization_reference, name, status, vertical, created_at, updated_at
       FROM workspaces WHERE workspace_reference = $1`,
      [reference]
    );
    return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
  }

  async findByOrganization(organizationReference: string): Promise<WorkspaceRecord[]> {
    const result = await this.client.query(
      `SELECT id, workspace_reference, organization_reference, name, status, vertical, created_at, updated_at
       FROM workspaces WHERE organization_reference = $1 ORDER BY created_at`,
      [organizationReference]
    );
    return result.rows.map((row) => this.mapRow(row));
  }

  async insert(record: Omit<WorkspaceRecord, 'id' | 'created_at' | 'updated_at'>): Promise<WorkspaceRecord> {
    const result = await this.client.query(
      `INSERT INTO workspaces (workspace_reference, organization_reference, name, status, vertical)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, workspace_reference, organization_reference, name, status, vertical, created_at, updated_at`,
      [record.workspace_reference, record.organization_reference, record.name, record.status, record.vertical]
    );
    return this.mapRow(result.rows[0]);
  }

  async updateStatus(id: string, status: string): Promise<void> {
    await this.client.query(`UPDATE workspaces SET status = $1, updated_at = NOW() WHERE id = $2`, [status, id]);
  }

  async exists(id: string): Promise<boolean> {
    const result = await this.client.query(`SELECT 1 FROM workspaces WHERE id = $1`, [id]);
    return result.rows.length > 0;
  }

  async existsByReference(reference: string): Promise<boolean> {
    const result = await this.client.query(`SELECT 1 FROM workspaces WHERE workspace_reference = $1`, [reference]);
    return result.rows.length > 0;
  }

  private mapRow(row: any): WorkspaceRecord {
    return {
      id: row.id,
      workspace_reference: row.workspace_reference,
      organization_reference: row.organization_reference,
      name: row.name,
      status: row.status,
      vertical: row.vertical,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }
}
