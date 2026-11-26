/** GrantRepository - PostgreSQL-backed grant repository for Authorization Engine.
 * 
 * Responsabilidades:
 * - consultar permisos otorgados
 * - mapear grants hacia AuthorizationEngine
 */

import { Pool, QueryResult } from 'pg';
import { loadPostgresConfig } from '../providers/postgres/config';

let pool: Pool | null = null;

function getPostgresPool(): Pool {
  if (!pool) {
    const { loadPostgresConfig } = await import('../providers/postgres/config');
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

/** Grant record from PostgreSQL. */
interface GrantRecord {
  grant_id: string;
  consumer_reference: string;
  decision: string;
  policy_id: string;
  created_at: string;
}

/** GrantRepository - PostgreSQL-backed grant repository. */
export class GrantRepository {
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

  /** Busca grant por consumer_reference y decision. */
  async getByConsumerAndDecision(consumer_reference: string, decision: string): Promise<{ grant_id: string; consumer_reference: string; decision: string; policy_id: string; created_at: string }[] | null> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT grant_id, consumer_reference, decision, policy_id, created_at FROM grants WHERE consumer_reference = $1 AND decision = $2',
        [consumer_reference, decision]
      );
      return result.rows;
    } catch (err) {
      console.error('Error finding grants in PostgreSQL', err);
      return [];
    } finally {
      client.release();
    }
  }

  /** Busca grant por grant_id. */
  async getByGrantId(grant_id: string): Promise<{ grant_id: string; consumer_reference: string; decision: string; policy_id: string; created_at: string } | null> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT grant_id, consumer_reference, decision, policy_id, created_at FROM grants WHERE grant_id = $1',
        [grant_id]
      );
      if (result.rows.length === 0) {
        return null;
      }
      return result.rows[0];
    } catch (err) {
      console.error('Error finding grant by grant_id in PostgreSQL', err);
      return null;
    } finally {
      client.release();
    }
  }

  /** Inserta un nuevo grant. */
  async createGrant(grant_id: string, consumer_reference: string, decision: string, policy_id: string): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      const result = await client.query(
        'INSERT INTO grants (grant_id, consumer_reference, decision, policy_id, created_at) VALUES ($1, $2, $3, $4, NOW())',
        [grant_id, consumer_reference, decision, policy_id]
      );
      return true;
    } catch (err) {
      console.error('Error creating grant in PostgreSQL', err);
      return false;
    } finally {
      client.release();
    }
  }
}