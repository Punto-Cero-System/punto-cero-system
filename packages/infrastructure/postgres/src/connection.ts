// @fileoverview PostgreSQL connection pool for Punto Cero System.
// Manages a single pg.Pool instance with safe acquisition and release.

import { Pool, PoolClient, QueryResult } from 'pg';
import { loadPostgresConfig, loadPostgresPoolConfig, PostgresConfig, PostgresPoolConfig } from './config';

let pool: Pool | null = null;

/**
 * Creates (or returns) the singleton PostgreSQL connection pool.
 * Safe to call multiple times; returns the same instance.
 */
export function getPool(config?: PostgresConfig, poolConfig?: PostgresPoolConfig): Pool {
  if (pool) return pool;

  const cfg = config ?? loadPostgresConfig();
  const pc = poolConfig ?? loadPostgresPoolConfig();

  pool = new Pool({
    host: cfg.host,
    port: cfg.port,
    database: cfg.database,
    user: cfg.user,
    password: cfg.password,
    max: pc.max,
    min: pc.min,
    idleTimeoutMillis: pc.idleTimeoutMillis,
    connectionTimeoutMillis: pc.connectionTimeoutMillis,
  });

  pool.on('error', (err: Error) => {
    // eslint-disable-next-line no-console
    console.error('Unexpected PostgreSQL pool error', err);
  });

  return pool;
}

/**
 * Closes the pool and clears the singleton. Used for tests and graceful shutdown.
 */
export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

/**
 * Acquires a client from the pool. The caller MUST release the client.
 */
export async function acquireClient(): Promise<PoolClient> {
  const p = getPool();
  return p.connect();
}

/**
 * Executes a query with automatic client acquisition/release.
 */
export async function query(text: string, params?: unknown[]): Promise<QueryResult> {
  const p = getPool();
  return p.query(text, params);
}

/**
 * Executes a query within a transaction. If the callback throws, the transaction
 * is rolled back; otherwise it is committed.
 */
export async function transaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await acquireClient();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {
      // Swallow rollback errors; the original error takes precedence.
    });
    throw err;
  } finally {
    client.release();
  }
}

/** Validates that the pool is connected and ready. */
export async function validateConnection(): Promise<boolean> {
  if (!pool) {
    return false;
  }
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (err) {
    console.error('PostgreSQL connection validation failed', err);
    return false;
  }
}
