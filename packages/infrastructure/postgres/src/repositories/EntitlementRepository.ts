// @fileoverview PostgreSQL repository for Entitlement entities.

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

export class EntitlementRepository extends BaseRepository implements EntitlementRepositoryAdapter {
  private readonly client: PoolClient;

  constructor(client: PoolClient) {
    super();
    this.client = client;
  }

  async findById(id: string): Promise<EntitlementRecord | null> {
    const result = await this.client.query(
      `SELECT id, entitlement_reference, workspace_reference, capability_reference, license_reference,
              limits, status, valid_from, valid_until, created_at, updated_at
       FROM entitlements WHERE id = $1`,
      [id]
    );
    return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
  }

  async findByReference(reference: string): Promise<EntitlementRecord | null> {
    const result = await this.client.query(
      `SELECT id, entitlement_reference, workspace_reference, capability_reference, license_reference,
              limits, status, valid_from, valid_until, created_at, updated_at
       FROM entitlements WHERE entitlement_reference = $1`,
      [reference]
    );
    return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
  }

  async findByWorkspaceAndCapability(workspaceReference: string, capabilityReference: string): Promise<EntitlementRecord[]> {
    const result = await this.client.query(
      `SELECT id, entitlement_reference, workspace_reference, capability_reference, license_reference,
              limits, status, valid_from, valid_until, created_at, updated_at
       FROM entitlements
       WHERE workspace_reference = $1 AND capability_reference = $2
       ORDER BY created_at`,
      [workspaceReference, capabilityReference]
    );
    return result.rows.map((row) => this.mapRow(row));
  }

  async insert(record: Omit<EntitlementRecord, 'id' | 'created_at' | 'updated_at'>): Promise<EntitlementRecord> {
    const result = await this.client.query(
      `INSERT INTO entitlements (entitlement_reference, workspace_reference, capability_reference,
                license_reference, limits, status, valid_from, valid_until)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, entitlement_reference, workspace_reference, capability_reference, license_reference,
                 limits, status, valid_from, valid_until, created_at, updated_at`,
      [
        record.entitlement_reference,
        record.workspace_reference,
        record.capability_reference,
        record.license_reference,
        record.limits,
        record.status,
        record.valid_from,
        record.valid_until,
      ]
    );
    return this.mapRow(result.rows[0]);
  }

  async updateStatus(id: string, status: string): Promise<void> {
    await this.client.query(`UPDATE entitlements SET status = $1, updated_at = NOW() WHERE id = $2`, [status, id]);
  }

  async exists(id: string): Promise<boolean> {
    const result = await this.client.query(`SELECT 1 FROM entitlements WHERE id = $1`, [id]);
    return result.rows.length > 0;
  }

  async existsByReference(reference: string): Promise<boolean> {
    const result = await this.client.query(`SELECT 1 FROM entitlements WHERE entitlement_reference = $1`, [reference]);
    return result.rows.length > 0;
  }

  private mapRow(row: any): EntitlementRecord {
    return {
      id: row.id,
      entitlement_reference: row.entitlement_reference,
      workspace_reference: row.workspace_reference,
      capability_reference: row.capability_reference,
      license_reference: row.license_reference,
      limits: row.limits ?? {},
      status: row.status,
      valid_from: row.valid_from,
      valid_until: row.valid_until,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }
}
