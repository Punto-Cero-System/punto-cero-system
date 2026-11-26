/** IdentityRepository - PostgreSQL-backed identity repository for Context Engine.
 * 
 * Responsabilidades:
 * - buscar identidad por id (UUID)
 * - buscar identidad por user_id_core
 * - mapear resultado PostgreSQL al contrato System
 */

import { Pool, QueryResult } from 'pg';
import { IdentityReference } from '../contracts/src/foundation/identity/IdentityReference';
import { loadPostgresConfig } from '../providers/postgres/config';

let pool: Pool | null = null;

function getPostgresPool(): Pool {
  if (!pool) {
    const config = loadPostgresConfig();
    pool = new Pool({
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password,
    });
  }
  return pool;
}

/** Identity record from PostgreSQL. */
interface IdentityRecord {
  id: string;
  user_id_core: string;
  status: string;
  created_at: string;
  updated_at: string;
  legacy_ids: string[];
}

/** IdentityRepository - PostgreSQL-backed identity repository. */
export class IdentityRepository {
  private readonly pool: Pool;

  constructor(customPool?: Pool) {
    this.pool = customPool ?? (await import('../providers/postgres/config').then(m => {
      const config = m.loadPostgresConfig();
      return new Pool({
        host: config.host,
        port: config.port,
        database: config.database,
        user: config.user,
        password: config.password,
      });
    }));
  }

  /** Busca identidad por UUID id. */
  async findById(id: string): Promise<IdentityReference | null> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT id, user_id_core, status, created_at, updated_at, legacy_ids FROM identities WHERE id = $1',
        [id]
      );
      if (result.rows.length === 0) {
        return null;
      }
      const row = result.rows[0];
      return {
        identity_reference: row.user_id_core,
        status: row.status,
        provider_reference: row.id,
      };
    } catch (err) {
      console.error('Error finding identity by ID in PostgreSQL', err);
      return null;
    } finally {
      client.release();
    }
  }

  /** Busca identidad por user_id_core. */
  async findByUserId(userIdCore: string): Promise<IdentityReference | null> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT id, user_id_core, status, created_at, updated_at, legacy_ids FROM identities WHERE user_id_core = $1',
        [userIdCore]
      );
      if (result.rows.length === 0) {
        return null;
      }
      const row = result.rows[0];
      return {
        identity_reference: row.user_id_core,
        status: row.status,
        provider_reference: row.id,
      };
    } catch (err) {
      console.error('Error finding identity by user_id_core in PostgreSQL', err);
      return null;
    } finally {
      client.release();
    }
  }

  /** Busca identidades por status. */
  async findByStatus(status: string): Promise<IdentityReference[]> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT id, user_id_core, status, created_at, updated_at, legacy_ids FROM identities WHERE status = $1',
        [status]
      );
      return result.rows.map((row: any) => ({
        identity_reference: row.user_id_core,
        status: row.status,
        provider_reference: row.id,
      }));
    } catch (err) {
      console.error('Error finding identities by status in PostgreSQL', err);
      return [];
    } finally {
      client.release();
    }
  }
}