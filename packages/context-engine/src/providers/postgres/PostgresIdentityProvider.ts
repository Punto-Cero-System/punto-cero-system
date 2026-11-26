// @fileoverview PostgresIdentityProvider - PostgreSQL-backed identity provider for Context Engine.
// Connects to punto_cero_system database to resolve identities persistently.

import { Pool, PoolClient, QueryResult } from 'pg';
import type { IdentityProvider } from 'punto-cero-contracts';
import type { IdentityReference as CoreIdentityReference } from 'punto-cero-contracts';
import { loadPostgresConfig } from '../postgres/config';

/** PostgresIdentityProvider - Resolves identities from PostgreSQL. */
export class PostgresIdentityProvider implements IdentityProvider {
  private readonly pool: Pool;

  constructor(pool?: Pool) {
    const config = loadPostgresConfig();
    this.pool = pool ?? new Pool({
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password,
    });
  }

  /** Retrieves an identity reference by identity_reference from the database. */
  async getIdentity(identity_reference: string): Promise<CoreIdentityReference | null> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT identity_reference, status, provider_reference FROM identities WHERE identity_reference = $1',
        [identity_reference]
      );
      if (result.rows.length === 0) {
        return null;
      }
      const row = result.rows[0];
      return {
        identity_reference: row.identity_reference,
        status: row.status,
        provider_reference: row.provider_reference,
      };
    } catch (err) {
      console.error('Error retrieving identity from PostgreSQL', err);
      return null;
    } finally {
      client.release();
    }
  }

  /** Retrieves an identity user_id_core from the database. */
  async getIdentityByUserId(user_id_core: string): Promise<CoreIdentityReference | null> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT identity_reference, status, provider_reference FROM identities WHERE user_id_core = $1',
        [user_id_core]
      );
      if (result.rows.length === 0) {
        return null;
      }
      const row = result.rows[0];
      return {
        identity_reference: row.identity_reference,
        status: row.status,
        provider_reference: row.provider_reference,
      };
    } catch (err) {
      console.error('Error retrieving identity by user_id_core from PostgreSQL', err);
      return null;
    } finally {
      client.release();
    }
  }
}