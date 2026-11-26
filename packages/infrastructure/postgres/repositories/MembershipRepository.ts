/** MembershipRepository - PostgreSQL-backed membership repository for Context Engine.
 * 
 * Responsabilidades:
 * - consultar membresía por identity-organization-workspace
 * - validar relación identity-workspace
 * - recuperar rol y status
 */

import { Pool, QueryResult } from 'pg';
import { Membership } from '../contracts/src/foundation/membership/Membership';
import { MembershipReference as CoreMembershipReference } from '../contracts/src/foundation/membership/MembershipReference';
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

/** Membership record from PostgreSQL. */
interface MembershipRecord {
  membership_reference: string;
  identity_reference: string;
  organization_reference: string;
  workspace_reference: string;
  role_references: string[];
  status: string;
  valid_from?: string;
  valid_until?: string;
}

/** MembershipRepository - PostgreSQL-backed membership repository. */
export class MembershipRepository {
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

  /** Consulta membresía por identity-organization-workspace. */
  async getByReferences(
    identity_reference: string,
    organization_reference: string,
    workspace_reference: string
  ): Promise<Membership | null> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        `SELECT membership_reference, identity_reference, organization_reference, workspace_reference, role_references, status, valid_from, valid_until
         FROM memberships
         WHERE identity_reference = $1
         AND organization_reference = $2
         AND workspace_reference = $3`,
        [identity_reference, organization_reference, workspace_reference]
      );
      if (result.rows.length === 0) {
        return null;
      }
      const row = result.rows[0];
      return {
        membership_reference: row.membership_reference,
        identity_reference: row.identity_reference,
        organization_reference: row.organization_reference,
        workspace_reference: row.workspace_reference,
        role_references: row.role_references || [],
        status: row.status,
        valid_from: row.valid_from,
        valid_until: row.valid_until,
      };
    } catch (err) {
      console.error('Error finding membership in PostgreSQL', err);
      return null;
    } finally {
      client.release();
    }
  }

  /** Valida que la membership sea activa. */
  async validateMembership(
    identity_reference: string,
    organization_reference: string,
    workspace_reference: string
  ): Promise<boolean> {
    const membership = await this.getByReferences(
      identity_reference,
      organization_reference,
      workspace_reference
    );
    if (!membership) {
      return false;
    }
    return membership.status === 'active';
  }

  /** Obtiene todas las memberships de una identidad en una organización. */
  async getByIdentityAndOrganization(
    identity_reference: string,
    organization_reference: string
  ): Promise<Membership[]> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        `SELECT membership_reference, identity_reference, organization_reference, workspace_reference, role_references, status, valid_from, valid_until
         FROM memberships
         WHERE identity_reference = $1
         AND organization_reference = $2`,
        [identity_reference, organization_reference]
      );
      return result.rows.map((row: any) => ({
        membership_reference: row.membership_reference,
        identity_reference: row.identity_reference,
        organization_reference: row.organization_reference,
        workspace_reference: row.workspace_reference,
        role_references: row.role_references || [],
        status: row.status,
        valid_from: row.valid_from,
        valid_until: row.valid_until,
      }));
    } catch (err) {
      console.error('Error finding memberships by identity and organization in PostgreSQL', err);
      return [];
    } finally {
      client.release();
    }
  }
}