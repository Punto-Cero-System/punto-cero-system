// @fileoverview PostgreSQL repository for Identity entities.
// Implements the IdentityRepositoryAdapter port.

import { PoolClient } from 'pg';
import { BaseRepository } from './base';

export interface IdentityRecord {
  id: string;
  user_id_core: string;
  status: string;
  created_at: Date;
  updated_at: Date;
  legacy_ids: string[];
}

export interface IdentityProviderLink {
  id: string;
  user_id_core: string;
  provider: string;
  provider_user_id: string;
  email_verified: boolean;
  created_at: Date;
}

export interface IdentityMapping {
  id: string;
  source_system: string;
  source_id: string;
  user_id_core: string;
  created_at: Date;
}

export interface IdentityRepositoryAdapter {
  findById(id: string): Promise<IdentityRecord | null>;
  findByUserIdCore(userIdCore: string): Promise<IdentityRecord | null>;
  findByProviderLink(provider: string, providerUserId: string): Promise<IdentityProviderLink | null>;
  findMappingBySource(sourceSystem: string, sourceId: string): Promise<IdentityMapping | null>;
  insertIdentity(record: Omit<IdentityRecord, 'id' | 'created_at' | 'updated_at'>): Promise<IdentityRecord>;
  insertProviderLink(link: Omit<IdentityProviderLink, 'id' | 'created_at'>): Promise<IdentityProviderLink>;
  insertMapping(mapping: Omit<IdentityMapping, 'id' | 'created_at'>): Promise<IdentityMapping>;
  updateStatus(id: string, status: string): Promise<void>;
  exists(id: string): Promise<boolean>;
  existsByUserIdCore(userIdCore: string): Promise<boolean>;
}

export class IdentityRepository extends BaseRepository implements IdentityRepositoryAdapter {
  private readonly client: PoolClient;

  constructor(client: PoolClient) {
    super();
    this.client = client;
  }

  async findById(id: string): Promise<IdentityRecord | null> {
    const result = await this.client.query(
      `SELECT id, user_id_core, status, created_at, updated_at, legacy_ids
       FROM identities WHERE id = $1`,
      [id]
    );
    return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
  }

  async findByUserIdCore(userIdCore: string): Promise<IdentityRecord | null> {
    const result = await this.client.query(
      `SELECT id, user_id_core, status, created_at, updated_at, legacy_ids
       FROM identities WHERE user_id_core = $1`,
      [userIdCore]
    );
    return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
  }

  async findByProviderLink(provider: string, providerUserId: string): Promise<IdentityProviderLink | null> {
    const result = await this.client.query(
      `SELECT id, user_id_core, provider, provider_user_id, email_verified, created_at
       FROM identity_providers WHERE provider = $1 AND provider_user_id = $2`,
      [provider, providerUserId]
    );
    return result.rows.length > 0 ? this.mapProviderRow(result.rows[0]) : null;
  }

  async findMappingBySource(sourceSystem: string, sourceId: string): Promise<IdentityMapping | null> {
    const result = await this.client.query(
      `SELECT id, source_system, source_id, user_id_core, created_at
       FROM identity_mappings WHERE source_system = $1 AND source_id = $2`,
      [sourceSystem, sourceId]
    );
    return result.rows.length > 0 ? this.mapMappingRow(result.rows[0]) : null;
  }

  async insertIdentity(record: Omit<IdentityRecord, 'id' | 'created_at' | 'updated_at'>): Promise<IdentityRecord> {
    const result = await this.client.query(
      `INSERT INTO identities (user_id_core, status, legacy_ids)
       VALUES ($1, $2, $3)
       RETURNING id, user_id_core, status, created_at, updated_at, legacy_ids`,
      [record.user_id_core, record.status, record.legacy_ids]
    );
    return this.mapRow(result.rows[0]);
  }

  async insertProviderLink(link: Omit<IdentityProviderLink, 'id' | 'created_at'>): Promise<IdentityProviderLink> {
    const result = await this.client.query(
      `INSERT INTO identity_providers (user_id_core, provider, provider_user_id, email_verified)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id_core, provider, provider_user_id, email_verified, created_at`,
      [link.user_id_core, link.provider, link.provider_user_id, link.email_verified]
    );
    return this.mapProviderRow(result.rows[0]);
  }

  async insertMapping(mapping: Omit<IdentityMapping, 'id' | 'created_at'>): Promise<IdentityMapping> {
    const result = await this.client.query(
      `INSERT INTO identity_mappings (source_system, source_id, user_id_core)
       VALUES ($1, $2, $3)
       RETURNING id, source_system, source_id, user_id_core, created_at`,
      [mapping.source_system, mapping.source_id, mapping.user_id_core]
    );
    return this.mapMappingRow(result.rows[0]);
  }

  async updateStatus(id: string, status: string): Promise<void> {
    await this.client.query(
      `UPDATE identities SET status = $1, updated_at = NOW() WHERE id = $2`,
      [status, id]
    );
  }

  async exists(id: string): Promise<boolean> {
    const result = await this.client.query(
      `SELECT 1 FROM identities WHERE id = $1`,
      [id]
    );
    return result.rows.length > 0;
  }

  async existsByUserIdCore(userIdCore: string): Promise<boolean> {
    const result = await this.client.query(
      `SELECT 1 FROM identities WHERE user_id_core = $1`,
      [userIdCore]
    );
    return result.rows.length > 0;
  }

  private mapRow(row: any): IdentityRecord {
    return {
      id: row.id,
      user_id_core: row.user_id_core,
      status: row.status,
      created_at: row.created_at,
      updated_at: row.updated_at,
      legacy_ids: row.legacy_ids ?? [],
    };
  }

  private mapProviderRow(row: any): IdentityProviderLink {
    return {
      id: row.id,
      user_id_core: row.user_id_core,
      provider: row.provider,
      provider_user_id: row.provider_user_id,
      email_verified: row.email_verified,
      created_at: row.created_at,
    };
  }

  private mapMappingRow(row: any): IdentityMapping {
    return {
      id: row.id,
      source_system: row.source_system,
      source_id: row.source_id,
      user_id_core: row.user_id_core,
      created_at: row.created_at,
    };
  }
}
