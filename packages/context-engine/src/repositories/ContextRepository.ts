/** ContextRepository - Persists and retrieves System Context in PostgreSQL.
 * 
 * Manages the persistence of SystemContext entities including identity, organization,
 * workspace, and license context. Provides create, retrieve, expiration, and audit
 * functionality for system context.
 */

import { Pool, QueryResult } from 'pg';
import type { SystemContext } from '../models/SystemContext';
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

/** Context record for database storage. */
interface ContextRecord {
  context_id: string;
  identity_id: string;
  organization_id: string;
  workspace_id: string;
  license_id: string;
  created_at: string;
  updated_at: string;
  expires_at?: string;
  status: string;
}

/** ContextRepository - Persists System Context in PostgreSQL. */
export class ContextRepository {
  private readonly pool: Pool;

  constructor(customPool?: Pool) {
    this.pool = customPool ?? getPostgresPool();
  }

  /** Create a new context record in the database. */
  async createContext(contextId: string, identityId: string, organizationId: string, workspaceId: string, licenseId: string): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      await client.query(
        `INSERT INTO system_context (context_id, identity_id, organization_id, workspace_id, license_id, created_at, updated_at, status)
         VALUES ($1, $2, $3, $4, $5, NOW(), NOW(), 'active')`,
        [contextId, identityId, organizationId, workspaceId, licenseId]
      );
      return true;
    } catch (err) {
      console.error('Error creating context in PostgreSQL', err);
      return false;
    } finally {
      client.release();
    }
  }

  /** Retrieve a context record from the database. */
  async getContext(contextId: string): Promise<SystemContext | null> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        `SELECT identity_id, organization_id, workspace_id, license_id, created_at, updated_at, status FROM system_context WHERE context_id = $1`,
        [contextId]
      );
      if (result.rows.length === 0) {
        return null;
      }
      const row = result.rows[0];
      return {
        identity: { identityId: row.identity_id, type: 'reference', status: row.status },
        organization: { organizationId: row.organization_id, name: 'reference', status: row.status },
        workspace: {
          workspaceId: row.workspace_id,
          organizationId: row.organization_id,
          type: 'reference',
          status: row.status,
        },
        license: { licenseId: row.license_id, type: 'reference', status: row.status },
      };
    } catch (err) {
      console.error('Error retrieving context from PostgreSQL', err);
      return null;
    } finally {
      client.release();
    }
  }

  /** Update context status and timestamp. */
  async updateContext(contextId: string): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      await client.query(
        `UPDATE system_context SET updated_at = NOW(), status = 'active' WHERE context_id = $1`,
        [contextId]
      );
      return true;
    } catch (err) {
      console.error('Error updating context in PostgreSQL', err);
      return false;
    } finally {
      client.release();
    }
  }

  /** Check if context has expired. */
  async checkExpiration(contextId: string): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        `SELECT expires_at FROM system_context WHERE context_id = $1`,
        [contextId]
      );
      if (result.rows.length === 0) {
        return false; // No context, consider expired
      }
      const row = result.rows[0];
      if (!row.expires_at) {
        return false; // No expiration set, not expired
      }
      const expiresAt = new Date(row.expires_at);
      const now = new Date();
      return now >= expiresAt; // Returns true if expired
    } catch (err) {
      console.error('Error checking context expiration in PostgreSQL', err);
      return false;
    } finally {
      client.release();
    }
  }
}