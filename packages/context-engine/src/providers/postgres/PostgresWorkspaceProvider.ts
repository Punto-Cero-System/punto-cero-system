// @fileoverview PostgresWorkspaceProvider - PostgreSQL-backed workspace provider for Context Engine.
// Connects to punto_cero_system database to resolve workspaces persistently.

import { Pool, PoolClient, QueryResult } from 'pg';
import type { WorkspaceProvider } from 'punto-cero-contracts';
import type { WorkspaceReference as CoreWorkspaceReference } from 'punto-cero-contracts';
import { loadPostgresConfig } from '../postgres/config';

/** PostgresWorkspaceProvider - Resolves workspaces from PostgreSQL. */
export class PostgresWorkspaceProvider implements WorkspaceProvider {
  private readonly pool: Pool;

  constructor(pool?: Pool) {
    const config = loadPostgresConfig();
    this.pool = pool ?? new Pool({
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password,
    });
  }

  /** Retrieves a workspace reference by workspace_reference from the database. */
  async getWorkspace(workspace_reference: string): Promise<CoreWorkspaceReference | null> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT workspace_reference, status, organization_reference FROM workspaces WHERE workspace_reference = $1',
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
      };
    } catch (err) {
      console.error('Error retrieving workspace from PostgreSQL', err);
      return null;
    } finally {
      client.release();
    }
  }

  /** Retrieves workspaces for a given organization. */
  async getWorkspacesByOrganization(organization_reference: string): Promise<CoreWorkspaceReference[]> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT workspace_reference, status, organization_reference FROM workspaces WHERE organization_reference = $1',
        [organization_reference]
      );
      return result.rows.map((row: any) => ({
        workspace_reference: row.workspace_reference,
        status: row.status,
        organization_reference: row.organization_reference,
      }));
    } catch (err) {
      console.error('Error retrieving workspaces by organization from PostgreSQL', err);
      return [];
    } finally {
      client.release();
    }
  }
}