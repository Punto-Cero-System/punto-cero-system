/** OrganizationRepository - PostgreSQL-backed organization repository for Context Engine.
 * 
 * Responsabilidades:
 * - obtener organización por referencia
 * - validar existencia
 * - recuperar relación con identidad (owner_reference)
 */

import { Pool, QueryResult } from 'pg';
import { OrganizationReference } from '../contracts/src/foundation/organization/OrganizationReference';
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

/** Organization record from PostgreSQL. */
interface OrganizationRecord {
  organization_reference: string;
  status: string;
  owner_reference: string;
  name: string;
  created_at: string;
  updated_at: string;
}

/** OrganizationRepository - PostgreSQL-backed organization repository. */
export class OrganizationRepository {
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

  /** Obtiene organización por organization_reference. */
  async getByReference(organization_reference: string): Promise<OrganizationReference | null> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT organization_reference, status, owner_reference, name FROM organizations WHERE organization_reference = $1',
        [organization_reference]
      );
      if (result.rows.length === 0) {
        return null;
      }
      const row = result.rows[0];
      return {
        organization_reference: row.organization_reference,
        status: row.status,
        owner_reference: row.owner_reference,
        name: row.name,
      };
    } catch (err) {
      console.error('Error finding organization in PostgreSQL', err);
      return null;
    } finally {
      client.release();
    }
  }

  /** Obtiene organización por owner_reference (identidad dueña). */
  async getByOwner(owner_reference: string): Promise<OrganizationReference[]> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT organization_reference, status, owner_reference, name FROM organizations WHERE owner_reference = $1',
        [owner_reference]
      );
      return result.rows.map((row: any) => ({
        organization_reference: row.organization_reference,
        status: row.status,
        owner_reference: row.owner_reference,
        name: row.name,
      }));
    } catch (err) {
      console.error('Error finding organizations by owner in PostgreSQL', err);
      return [];
    } finally {
      client.release();
    }
  }

  /** Valida que la organización existe y está activa. */
  async existsAndActive(organization_reference: string): Promise<boolean> {
    const org = await this.getByReference(organization_reference);
    return org !== null && org.status === 'active';
  }
}