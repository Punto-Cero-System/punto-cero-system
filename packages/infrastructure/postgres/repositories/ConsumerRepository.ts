/** ConsumerRepository - PostgreSQL-backed consumer repository for Consumer Registry.
 * 
 * Responsabilidades:
 * - consultar consumidores registrados
 * - validar consumerId y status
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

/** Consumer record from PostgreSQL. */
interface ConsumerRecord {
  consumer_reference: string;
  consumer_type: string;
  consumer_status: string;
  capabilities: string[];
  created_at: string;
  updated_at: string;
}

/** ConsumerRepository - PostgreSQL-backed consumer repository. */
export class ConsumerRepository {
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

  /** Busca consumidor por consumer_reference. */
  async getByReference(consumer_reference: string): Promise<{ consumer_reference: string; consumer_type: string; consumer_status: string; capabilities: string[] } | null> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT consumer_reference, consumer_type, consumer_status, capabilities FROM consumers WHERE consumer_reference = $1',
        [consumer_reference]
      );
      if (result.rows.length === 0) {
        return null;
      }
      const row = result.rows[0];
      return {
        consumer_reference: row.consumer_reference,
        consumer_type: row.consumer_type,
        consumer_status: row.consumer_status,
        capabilities: row.capabilities || [],
      };
    } catch (err) {
      console.error('Error finding consumer in PostgreSQL', err);
      return null;
    } finally {
      client.release();
    }
  }

  /** Valida que el consumer existe y está activo. */
  async existsAndActive(consumer_reference: string): Promise<boolean> {
    const consumer = await this.getByReference(consumer_reference);
    return consumer !== null && consumer.consumer_status === 'active';
  }

  /** Obtiene capabilities de un consumer. */
  async getCapabilities(consumer_reference: string): Promise<string[]> {
    const consumer = await this.getByReference(consumer_reference);
    return consumer ? consumer.capabilities : [];
  }
}