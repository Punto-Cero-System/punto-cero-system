/** EntitlementRepository - PostgreSQL-backed entitlement repository for Context Engine.
 * 
 * Responsabilidades:
 * - consultar capacidades habilitadas por licencia
 * - validar relación workspace-license-capability
 */

import { Pool, QueryResult } from 'pg';
import { Entitlement } from '../contracts/src/foundation/entitlement/Entitlement';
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

/** Entitlement record from PostgreSQL. */
interface EntitlementRecord {
  entitlement_reference: string;
  workspace_reference: string;
  license_reference: string;
  capability_reference: string;
  status: string;
  valid_from?: string;
  valid_until?: string;
}

/** EntitlementRepository - PostgreSQL-backed entitlement repository. */
export class EntitlementRepository {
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

  /** Consulta entitlement por workspace-license-capability. */
  async getByWorkspaceLicenseCapability(
    workspace_reference: string,
    license_reference: string,
    capability_reference: string
  ): Promise<Entitlement | null> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        `SELECT entitlement_reference, workspace_reference, license_reference, capability_reference, status, valid_from, valid_until
         FROM entitlements
         WHERE workspace_reference = $1
         AND license_reference = $2
         AND capability_reference = $3`,
        [workspace_reference, license_reference, capability_reference]
      );
      if (result.rows.length === 0) {
        return null;
      }
      const row = result.rows[0];
      return {
        entitlement_reference: row.entitlement_reference,
        workspace_reference: row.workspace_reference,
        license_reference: row.license_reference,
        capability_reference: row.capability_reference,
        status: row.status,
        valid_from: row.valid_from,
        valid_until: row.valid_until,
      };
    } catch (err) {
      console.error('Error finding entitlement in PostgreSQL', err);
      return null;
    } finally {
      client.release();
    }
  }

  /** Obtiene capacidades habilitadas por workspace y licencia. */
  async getByWorkspaceLicense(
    workspace_reference: string,
    license_reference: string
  ): Promise<string[]> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        `SELECT capability_reference FROM entitlements
         WHERE workspace_reference = $1
         AND license_reference = $2`,
        [workspace_reference, license_reference]
      );
      return result.rows.map((row: any) => row.capability_reference);
    } catch (err) {
      console.error('Error getting entitlements by workspace and license in PostgreSQL', err);
      return [];
    } finally {
      client.release();
    }
  }

  /** Valida que la entitlement sea activa. */
  async isActive(entitlement_reference: string): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT status, valid_from, valid_until FROM entitlements WHERE entitlement_reference = $1',
        [entitlement_reference]
      );
      if (result.rows.length === 0) {
        return false;
      }
      const row = result.rows[0];
      const status = row.status;
      
      if (status !== 'active') {
        return false;
      }
      
      // Validar fechas si existen
      const now = new Date();
      if (row.valid_from) {
        const fromDate = new Date(row.valid_from);
        if (now < fromDate) {
          return false;
        }
      }
      if (row.valid_until) {
        const untilDate = new Date(row.valid_until);
        if (now >= untilDate) {
          return false;
        }
      }
      
      return true;
    } catch (err) {
      console.error('Error validating entitlement in PostgreSQL', err);
      return false;
    } finally {
      client.release();
    }
  }
}