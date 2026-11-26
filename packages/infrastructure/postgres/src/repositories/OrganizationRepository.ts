// @fileoverview PostgreSQL repository for Organization entities.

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

export class OrganizationRepository extends BaseRepository implements OrganizationRepositoryAdapter {
  private readonly client: PoolClient;

  constructor(client: PoolClient) {
    super();
    this.client = client;
  }

  async findById(id: string): Promise<OrganizationRecord | null> {
    const result = await this.client.query(
      `SELECT id, organization_reference, name, status, owner_reference, created_at, updated_at
       FROM organizations WHERE id = $1`,
      [id]
    );
    return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
  }

  async findByReference(reference: string): Promise<OrganizationRecord | null> {
    const result = await this.client.query(
      `SELECT id, organization_reference, name, status, owner_reference, created_at, updated_at
       FROM organizations WHERE organization_reference = $1`,
      [reference]
    );
    return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
  }

  async findByOwner(ownerReference: string): Promise<OrganizationRecord[]> {
    const result = await this.client.query(
      `SELECT id, organization_reference, name, status, owner_reference, created_at, updated_at
       FROM organizations WHERE owner_reference = $1 ORDER BY created_at`,
      [ownerReference]
    );
    return result.rows.map((row) => this.mapRow(row));
  }

  async insert(record: Omit<OrganizationRecord, 'id' | 'created_at' | 'updated_at'>): Promise<OrganizationRecord> {
    const result = await this.client.query(
      `INSERT INTO organizations (organization_reference, name, status, owner_reference)
       VALUES ($1, $2, $3, $4)
       RETURNING id, organization_reference, name, status, owner_reference, created_at, updated_at`,
      [record.organization_reference, record.name, record.status, record.owner_reference]
    );
    return this.mapRow(result.rows[0]);
  }

  async updateStatus(id: string, status: string): Promise<void> {
    await this.client.query(
      `UPDATE organizations SET status = $1, updated_at = NOW() WHERE id = $2`,
      [status, id]
    );
  }

  async exists(id: string): Promise<boolean> {
    const result = await this.client.query(`SELECT 1 FROM organizations WHERE id = $1`, [id]);
    return result.rows.length > 0;
  }

  async existsByReference(reference: string): Promise<boolean> {
    const result = await this.client.query(`SELECT 1 FROM organizations WHERE organization_reference = $1`, [reference]);
    return result.rows.length > 0;
  }

  private mapRow(row: any): OrganizationRecord {
    return {
      id: row.id,
      organization_reference: row.organization_reference,
      name: row.name,
      status: row.status,
      owner_reference: row.owner_reference,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }
}
