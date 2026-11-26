/** SessionRepository - Persists and retrieves System Sessions in PostgreSQL.
 * 
 * Manages user session entities with creation, retrieval, expiration, and audit
 * functionality. Sessions are linked to identity references and have time-bound
 * validity.
 */

import { Pool, QueryResult } from 'pg';
import type { ContextIdentity } from '../models/ContextIdentity';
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

/** Session record for database storage. */
interface SessionRecord {
  session_id: string;
  identity_id: string;
  started_at: string;
  last_accessed: string;
  expires_at: string;
  status: string;
  metadata?: Record<string, unknown>;
}

/** SessionRepository - Persists System Sessions in PostgreSQL. */
export class SessionRepository {
  private readonly pool: Pool;

  constructor(customPool?: Pool) {
    this.pool = customPool ?? getPostgresPool();
  }

  /** Create a new session record in the database. */
  async createSession(sessionId: string, identityId: string): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      await client.query(
        `INSERT INTO system_sessions (session_id, identity_id, started_at, last_accessed, expires_at, status)
         VALUES ($1, $2, NOW(), NOW(), NOW() + INTERVAL '24 hours', 'active')`,
        [sessionId, identityId]
      );
      return true;
    } catch (err) {
      console.error('Error creating session in PostgreSQL', err);
      return false;
    } finally {
      client.release();
    }
  }

  /** Retrieve a session record from the database. */
  async getSession(sessionId: string): Promise<ContextIdentity | null> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        `SELECT identity_id, started_at, last_accessed, expires_at, status FROM system_sessions WHERE session_id = $1`,
        [sessionId]
      );
      if (result.rows.length === 0) {
        return null;
      }
      const row = result.rows[0];
      return {
        identityId: row.identity_id,
        type: 'reference',
        status: row.status,
      };
    } catch (err) {
      console.error('Error retrieving session from PostgreSQL', err);
      return null;
    } finally {
      client.release();
    }
  }

  /** Update session last_accessed timestamp. */
  async updateSessionAccess(sessionId: string): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      await client.query(
        `UPDATE system_sessions SET last_accessed = NOW() WHERE session_id = $1`,
        [sessionId]
      );
      return true;
    } catch (err) {
      console.error('Error updating session in PostgreSQL', err);
      return false;
    } finally {
      client.release();
    }
  }

  /** Check if session has expired. */
  async checkSessionExpiration(sessionId: string): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        `SELECT expires_at FROM system_sessions WHERE session_id = $1`,
        [sessionId]
      );
      if (result.rows.length === 0) {
        return true; // Session not found, consider expired
      }
      const row = result.rows[0];
      const expiresAt = new Date(row.expires_at);
      const now = new Date();
      return now >= expiresAt; // Returns true if expired
    } catch (err) {
      console.error('Error checking session expiration in PostgreSQL', err);
      return true;
    } finally {
      client.release();
    }
  }

  /** Invalidates a session (sets status to revoked). */
  async invalidateSession(sessionId: string): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      await client.query(
        `UPDATE system_sessions SET status = 'revoked' WHERE session_id = $1`,
        [sessionId]
      );
      return true;
    } catch (err) {
      console.error('Error invalidating session in PostgreSQL', err);
      return false;
    } finally {
      client.release();
    }
  }

  /** Get sessions by identity ID. */
  async getSessionsByIdentity(identityId: string): Promise<ContextIdentity[]> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        `SELECT session_id, identity_id, started_at, last_accessed, expires_at, status FROM system_sessions WHERE identity_id = $1`,
        [identityId]
      );
      return result.rows.map((row: any) => ({
        identityId: row.identity_id,
        type: 'reference',
        status: row.status,
      }));
    } catch (err) {
      console.error('Error retrieving sessions by identity from PostgreSQL', err);
      return [];
    } finally {
      client.release();
    }
  }
}