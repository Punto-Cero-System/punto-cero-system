/** WorkspaceRepository - PostgreSQL-backed workspace repository for Context Engine.
 * 
 * Responsabilidades:
 * - obtener workspace por referencia
 * - validar pertenencia a organización
 * - recuperar estado activo
 */

import { Pool, QueryResult } from 'pg';
import { WorkspaceReference } from '../contracts/src/foundation/workspace/WorkspaceReference';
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

/** Workspace record from PostgreSQL. */
interface WorkspaceRecord {
  workspace_reference: string;
  status: string;
  organization_reference: string;
  name: string;
  vertical: string;
  created_at: string;
  updated_at: string;
}

/** WorkspaceRepository - PostgreSQL-backed workspace repository. */
export class WorkspaceRepository {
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

  /** Obtiene workspace por workspace_reference. */
  async getByReference(workspace_reference: string): Promise<WorkspaceReference | null> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT workspace_reference, status, organization_reference, name, vertical FROM workspaces WHERE workspace_reference = $1',
        [workspace_reference]
      );
      if (result.rows.length === 0) {
        return null;
      }
      const row = result.rows[0];
      return {
        workspace_reference: row.workspace_reference,
        status: row.status,
        organization_reference: row.organization_reference,
        name: row.name,
        vertical: row.vertical,
      };
    } catch (err) {
      console.error('Error finding workspace in PostgreSQL', err);
      return null;
    } finally {
      client.release();
    }
  }

  /** Obtiene workspaces por organización. */
  async getByOrganization(organization_reference: string): Promise<WorkspaceReference[]> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT workspace_reference, status, organization_reference, name, vertical FROM workspaces WHERE organization_reference = $1',
        [organization_reference]
      );
      return result.rows.map((row: any) => ({
        workspace_reference: row.workspace_reference,
        status: row.status,
        organization_reference: row.organization_reference,
        name: row.name,
        vertical: row.vertical,
      }));
    } catch (err) {
      console.error('Error finding workspaces by organization in PostgreSQL', err);
      return [];
    } finally {
      client.release();
    }
  }

  /** Valida que el workspace existe, está activo y pertenece a la organización. */
  async existsAndBelongsToOrganization(workspace_reference: string, organization_reference: string): Promise<boolean> {
    const ws = await this.getByReference(workspace_reference);
    return ws !== null && ws.status === 'active' && ws.organization_reference === organization_reference;
  }
}