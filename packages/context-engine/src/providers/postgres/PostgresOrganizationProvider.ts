// @fileoverview PostgresOrganizationProvider - PostgreSQL-backed organization provider for Context Engine.
// Connects to punto_cero_system database to resolve organizations persistently.

import { Pool, PoolClient, QueryResult } from 'pg';
import type { OrganizationProvider } from 'punto-cero-contracts';
import type { OrganizationReference as CoreOrganizationReference } from 'punto-cero-contracts';
import { loadPostgresConfig } from '../postgres/config';

/** PostgresOrganizationProvider - Resolves organizations from PostgreSQL. */
export class PostgresOrganizationProvider implements OrganizationProvider {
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

  /** Retrieves an organization reference by organization_reference from the database. */
  async getOrganization(organization_reference: string): Promise<CoreOrganizationReference | null> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT organization_reference, status, owner_reference FROM organizations WHERE organization_reference = $1',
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
      };
    } catch (err) {
      console.error('Error retrieving organization from PostgreSQL', err);
      return null;
    } finally {
      client.release();
    }
  }

  /** Retrieves organizations for a given owner. */
  async getOrganizationsByOwner(owner_reference: string): Promise<CoreOrganizationReference[]> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        'SELECT organization_reference, status, owner_reference FROM organizations WHERE owner_reference = $1',
        [owner_reference]
      );
      return result.rows.map((row: any) => ({
        organization_reference: row.organization_reference,
        status: row.status,
        owner_reference: row.owner_reference,
      }));
    } catch (err) {
      console.error('Error retrieving organizations by owner from PostgreSQL', err);
      return [];
    } finally {
      client.release();
    }
  }
}