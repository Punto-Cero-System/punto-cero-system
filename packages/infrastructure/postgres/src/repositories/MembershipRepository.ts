// @fileoverview PostgreSQL repository for Membership entities.

import { PoolClient } from 'pg';
import { BaseRepository } from './base';

export interface MembershipRecord {
  id: string;
  membership_reference: string;
  identity_reference: string;
  organization_reference: string;
  workspace_reference: string | null;
  scope: 'organization' | 'workspace';
  role_references: string[];
  status: string;
  valid_from: Date | null;
  valid_until: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface MembershipRepositoryAdapter {
  findById(id: string): Promise<MembershipRecord | null>;
  findByReference(reference: string): Promise<MembershipRecord | null>;
  findByIdentityAndOrganization(identityReference: string, organizationReference: string): Promise<MembershipRecord[]>;
  findByIdentityAndWorkspace(identityReference: string, workspaceReference: string): Promise<MembershipRecord[]>;
  insert(record: Omit<MembershipRecord, 'id' | 'created_at' | 'updated_at'>): Promise<MembershipRecord>;
  updateStatus(id: string, status: string): Promise<void>;
  exists(id: string): Promise<boolean>;
  existsByReference(reference: string): Promise<boolean>;
}

export class MembershipRepository extends BaseRepository implements MembershipRepositoryAdapter {
  private readonly client: PoolClient;

  constructor(client: PoolClient) {
    super();
    this.client = client;
  }

  async findById(id: string): Promise<MembershipRecord | null> {
    const result = await this.client.query(
      `SELECT id, membership_reference, identity_reference, organization_reference, workspace_reference,
              scope, role_references, status, valid_from, valid_until, created_at, updated_at
       FROM memberships WHERE id = $1`,
      [id]
    );
    return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
  }

  async findByReference(reference: string): Promise<MembershipRecord | null> {
    const result = await this.client.query(
      `SELECT id, membership_reference, identity_reference, organization_reference, workspace_reference,
              scope, role_references, status, valid_from, valid_until, created_at, updated_at
       FROM memberships WHERE membership_reference = $1`,
      [reference]
    );
    return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
  }

  async findByIdentityAndOrganization(identityReference: string, organizationReference: string): Promise<MembershipRecord[]> {
    const result = await this.client.query(
      `SELECT id, membership_reference, identity_reference, organization_reference, workspace_reference,
              scope, role_references, status, valid_from, valid_until, created_at, updated_at
       FROM memberships
       WHERE identity_reference = $1 AND organization_reference = $2
       ORDER BY created_at`,
      [identityReference, organizationReference]
    );
    return result.rows.map((row) => this.mapRow(row));
  }

  async findByIdentityAndWorkspace(identityReference: string, workspaceReference: string): Promise<MembershipRecord[]> {
    const result = await this.client.query(
      `SELECT id, membership_reference, identity_reference, organization_reference, workspace_reference,
              scope, role_references, status, valid_from, valid_until, created_at, updated_at
       FROM memberships
       WHERE identity_reference = $1 AND workspace_reference = $2
       ORDER BY created_at`,
      [identityReference, workspaceReference]
    );
    return result.rows.map((row) => this.mapRow(row));
  }

  async insert(record: Omit<MembershipRecord, 'id' | 'created_at' | 'updated_at'>): Promise<MembershipRecord> {
    const result = await this.client.query(
      `INSERT INTO memberships (membership_reference, identity_reference, organization_reference,
                workspace_reference, scope, role_references, status, valid_from, valid_until)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, membership_reference, identity_reference, organization_reference, workspace_reference,
                 scope, role_references, status, valid_from, valid_until, created_at, updated_at`,
      [
        record.membership_reference,
        record.identity_reference,
        record.organization_reference,
        record.workspace_reference,
        record.scope,
        record.role_references,
        record.status,
        record.valid_from,
        record.valid_until,
      ]
    );
    return this.mapRow(result.rows[0]);
  }

  async updateStatus(id: string, status: string): Promise<void> {
    await this.client.query(`UPDATE memberships SET status = $1, updated_at = NOW() WHERE id = $2`, [status, id]);
  }

  async exists(id: string): Promise<boolean> {
    const result = await this.client.query(`SELECT 1 FROM memberships WHERE id = $1`, [id]);
    return result.rows.length > 0;
  }

  async existsByReference(reference: string): Promise<boolean> {
    const result = await this.client.query(`SELECT 1 FROM memberships WHERE membership_reference = $1`, [reference]);
    return result.rows.length > 0;
  }

  private mapRow(row: any): MembershipRecord {
    return {
      id: row.id,
      membership_reference: row.membership_reference,
      identity_reference: row.identity_reference,
      organization_reference: row.organization_reference,
      workspace_reference: row.workspace_reference,
      scope: row.scope,
      role_references: row.role_references ?? [],
      status: row.status,
      valid_from: row.valid_from,
      valid_until: row.valid_until,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }
}
