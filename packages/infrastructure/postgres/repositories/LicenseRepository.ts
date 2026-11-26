/** LicenseRepository - PostgreSQL-backed license repository for Context Engine.
 * 
 * Responsabilidades:
 * - obtener licencia activa por organización
 * - validar expiración
 * - recuperar estado y capability_references
 */

import { Pool, QueryResult } from 'pg';
import { LicenseReference } from '../contracts/src/foundation/licensing/LicenseReference';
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

/** License record from PostgreSQL. */
interface LicenseRecord {
  license_reference: string;
  organization_reference: string;
  status: string;
  capability_references: string[];
  limits?: Record<string, number>;
  valid_from?: string;
  valid_until?: string;
}

/** LicenseRepository - PostgreSQL-backed license repository. */
export class LicenseRepository {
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

  /** Obtiene licencia por organization_reference. */
  async getByOrganization(organization_reference: string): Promise<LicenseReference | null> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT license_reference, status, capability_references, limits, valid_from, valid_until FROM licenses WHERE organization_reference = $1',
        [organization_reference]
      );
      if (result.rows.length === 0) {
        return null;
      }
      const row = result.rows[0];
      return {
        license_reference: row.license_reference,
        organization_reference: row.organization_reference,
        status: row.status,
        capability_references: row.capability_references || [],
        limits: row.limits,
        valid_from: row.valid_from,
        valid_until: row.valid_until,
      };
    } catch (err) {
      console.error('Error finding license in PostgreSQL', err);
      return null;
    } finally {
      client.release();
    }
  }

  /** Valida que la licencia sea activa y no expirada. */
  async isActive(license_reference: string): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT status, valid_from, valid_until FROM licenses WHERE license_reference = $1',
        [license_reference]
      );
      if (result.rows.length === 0) {
        return false;
      }
      const row = result.rows[0];
      const status = row.status;
      const valid_from = row.valid_from;
      const valid_until = row.valid_until;
      
      // Status debe ser active, trial o pending
      if (status !== 'active' && status !== 'trial' && status !== 'pending') {
        return false;
      }
      
      // Validar fechas si existen
      const now = new Date();
      if (valid_from) {
        const fromDate = new Date(valid_from);
        if (now < fromDate) {
          return false;
        }
      }
      if (valid_until) {
        const untilDate = new Date(valid_until);
        if (now >= untilDate) {
          return false;
        }
      }
      
      return true;
    } catch (err) {
      console.error('Error validating license in PostgreSQL', err);
      return false;
    } finally {
      client.release();
    }
  }

  /** Obtiene capability_references de una licencia. */
  async getCapabilities(license_reference: string): Promise<string[]> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT capability_references FROM licenses WHERE license_reference = $1',
        [license_reference]
      );
      if (result.rows.length === 0) {
        return [];
      }
      return result.rows[0].capability_references || [];
    } catch (err) {
      console.error('Error getting license capabilities in PostgreSQL', err);
      return [];
    } finally {
      client.release();
    }
  }
}