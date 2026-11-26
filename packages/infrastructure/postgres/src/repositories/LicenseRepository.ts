// @fileoverview PostgreSQL repository for License entities.

import { PoolClient } from 'pg';
import { BaseRepository } from './base';

export interface LicenseRecord {
  id: string;
  license_reference: string;
  organization_reference: string;
  status: string;
  capability_references: string[];
  limits: Record<string, number>;
  valid_from: Date | null;
  valid_until: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface LicenseRepositoryAdapter {
  findById(id: string): Promise<LicenseRecord | null>;
  findByReference(reference: string): Promise<LicenseRecord | null>;
  findByOrganization(organizationReference: string): Promise<LicenseRecord[]>;
  insert(record: Omit<LicenseRecord, 'id' | 'created_at' | 'updated_at'>): Promise<LicenseRecord>;
  updateStatus(id: string, status: string): Promise<void>;
  exists(id: string): Promise<boolean>;
  existsByReference(reference: string): Promise<boolean>;
}

export class LicenseRepository extends BaseRepository implements LicenseRepositoryAdapter {
  private readonly client: PoolClient;

  constructor(client: PoolClient) {
    super();
    this.client = client;
  }

  async findById(id: string): Promise<LicenseRecord | null> {
    const result = await this.client.query(
      `SELECT id, license_reference, organization_reference, status, capability_references,
              limits, valid_from, valid_until, created_at, updated_at
       FROM licenses WHERE id = $1`,
      [id]
    );
    return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
  }

  async findByReference(reference: string): Promise<LicenseRecord | null> {
    const result = await this.client.query(
      `SELECT id, license_reference, organization_reference, status, capability_references,
              limits, valid_from, valid_until, created_at, updated_at
       FROM licenses WHERE license_reference = $1`,
      [reference]
    );
    return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
  }

  async findByOrganization(organizationReference: string): Promise<LicenseRecord[]> {
    const result = await this.client.query(
      `SELECT id, license_reference, organization_reference, status, capability_references,
              limits, valid_from, valid_until, created_at, updated_at
       FROM licenses WHERE organization_reference = $1 ORDER BY created_at`,
      [organizationReference]
    );
    return result.rows.map((row) => this.mapRow(row));
  }

  async insert(record: Omit<LicenseRecord, 'id' | 'created_at' | 'updated_at'>): Promise<LicenseRecord> {
    const result = await this.client.query(
      `INSERT INTO licenses (license_reference, organization_reference, status, capability_references,
                limits, valid_from, valid_until)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, license_reference, organization_reference, status, capability_references,
                 limits, valid_from, valid_until, created_at, updated_at`,
      [
        record.license_reference,
        record.organization_reference,
        record.status,
        record.capability_references,
        record.limits,
        record.valid_from,
        record.valid_until,
      ]
    );
    return this.mapRow(result.rows[0]);
  }

  async updateStatus(id: string, status: string): Promise<void> {
    await this.client.query(`UPDATE licenses SET status = $1, updated_at = NOW() WHERE id = $2`, [status, id]);
  }

  async exists(id: string): Promise<boolean> {
    const result = await this.client.query(`SELECT 1 FROM licenses WHERE id = $1`, [id]);
    return result.rows.length > 0;
  }

  async existsByReference(reference: string): Promise<boolean> {
    const result = await this.client.query(`SELECT 1 FROM licenses WHERE license_reference = $1`, [reference]);
    return result.rows.length > 0;
  }

  private mapRow(row: any): LicenseRecord {
    return {
      id: row.id,
      license_reference: row.license_reference,
      organization_reference: row.organization_reference,
      status: row.status,
      capability_references: row.capability_references ?? [],
      limits: row.limits ?? {},
      valid_from: row.valid_from,
      valid_until: row.valid_until,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }
}
