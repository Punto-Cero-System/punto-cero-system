// @fileoverview PostgresMembershipProvider - PostgreSQL-backed membership provider for Context Engine.
// Connects to punto_cero_system database to resolve memberships persistently.

import { Pool, PoolClient, QueryResult } from 'pg';
import type { Membership } from 'punto-cero-contracts';
import { loadPostgresConfig } from '../postgres/config';

/** PostgresMembershipProvider - Resolves memberships from PostgreSQL. */
export class PostgresMembershipProvider {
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

  /** Retrieves a membership by identity, organization, and workspace references. */
  async getMembership(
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
        scope: 'workspace',
        status: row.status,
        valid_from: row.valid_from,
        valid_until: row.valid_until,
      };
    } catch (err) {
      console.error('Error retrieving membership from PostgreSQL', err);
      return null;
    } finally {
      client.release();
    }
  }

  /** Validates that an identity has valid membership in an organization and workspace. */
  async validateMembership(
    identity_reference: string,
    organization_reference: string,
    workspace_reference: string
  ): Promise<boolean> {
    const membership = await this.getMembership(identity_reference, organization_reference, workspace_reference);
    if (!membership) {
      return false;
    }
    return membership.status === 'active';
  }

  /** Retrieves all memberships for an identity in a specific organization. */
  async getMembershipsByIdentityAndOrganization(
    identity_reference: string,
    organization_reference: string
  ): Promise<Membership[]> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        `SELECT membership_reference, identity_reference, organization_reference, workspace_reference, role_references, status, valid_from, valid_until, scope
         FROM memberships
         WHERE identity_reference = $1
         AND organization_reference = $2`,
        [identity_reference, organization_reference]
      );
      return result.rows.map((row: any) => ({
        membership_reference: row.membership_reference,
        identity_reference: row.identity_reference,
        organization_reference: row.organization_reference,
        role_references: row.role_references || [],
        scope: row.scope,
        ...(row.scope === 'workspace' ? { workspace_reference: row.workspace_reference } : {}),
        status: row.status,
        valid_from: row.valid_from,
        valid_until: row.valid_until,
      }));
    } catch (err) {
      console.error('Error retrieving memberships by identity and organization from PostgreSQL', err);
      return [];
    } finally {
      client.release();
    }
  }

  /** Retrieves all memberships for an identity across all organizations. */
  async getAllMembershipsByIdentity(
    identity_reference: string
  ): Promise<Membership[]> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(
        `SELECT membership_reference, identity_reference, organization_reference, workspace_reference, role_references, status, valid_from, valid_until, scope
         FROM memberships
         WHERE identity_reference = $1`,
        [identity_reference]
      );
      return result.rows.map((row: any) => ({
        membership_reference: row.membership_reference,
        identity_reference: row.identity_reference,
        organization_reference: row.organization_reference,
        role_references: row.role_references || [],
        scope: row.scope,
        ...(row.scope === 'workspace' ? { workspace_reference: row.workspace_reference } : {}),
        status: row.status,
        valid_from: row.valid_from,
        valid_until: row.valid_until,
      }));
    } catch (err) {
      console.error('Error retrieving all memberships by identity from PostgreSQL', err);
      return [];
    } finally {
      client.release();
    }
  }
}