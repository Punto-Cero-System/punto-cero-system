import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ConsumerAssignmentResolver } from '../../../contracts/src';
import { AuthorizationEngine } from '../../../consumer-registry/src/authorization/AuthorizationEngine';
import { PostgresAuthorizationResolver } from '../../../consumer-registry/src/authorization/PostgresAuthorizationResolver';
import { DefaultConsumerRegistry } from '../../../consumer-registry/src/registry';
import {
  closePool,
  getPool,
} from '../src/connection';
import {
  AuditRepository,
  ConsumerRepository,
  EntitlementRepository,
  GrantRepository,
  IdentityRepository,
  LicenseRepository,
  MembershipRepository,
  OrganizationRepository,
  WorkspaceRepository,
} from '../src/repositories';

const identityReference = 'test.id.2';
const organizationReference = 'test.org.2';
const workspaceReference = 'test.workspace.2';
const consumerReference = 'test.consumer.2';
const capabilityReference = 'system.context.read';
const roleReference = 'authorization-runtime-reader';

function createRepositories(client: PoolClient) {
  const audit = new AuditRepository(client);
  return {
    audit,
    repositories: {
      identity: new IdentityRepository(client),
      organization: new OrganizationRepository(client),
      workspace: new WorkspaceRepository(client),
      membership: new MembershipRepository(client),
      license: new LicenseRepository(client),
      entitlement: new EntitlementRepository(client),
      consumer: new ConsumerRepository(client),
      grant: new GrantRepository(client),
      audit,
    },
  };
}

function createResolver(client: PoolClient): {
  resolver: PostgresAuthorizationResolver;
  audit: AuditRepository;
} {
  const consumerRegistry = new DefaultConsumerRegistry();
  const authorizationEngine = new AuthorizationEngine(consumerRegistry, [{
    policy_reference: 'authorization-runtime-certification',
    effect: 'ALLOW',
    consumer_reference: consumerReference,
    capability_reference: capabilityReference,
    action: 'read',
    membership_scope: 'workspace',
    role_references: [roleReference],
    organization_reference: organizationReference,
    workspace_reference: workspaceReference,
  }]);
  const assignmentResolver: ConsumerAssignmentResolver = {
    async resolveAssignment(workspace, consumer) {
      if (workspace !== workspaceReference || consumer !== consumerReference) return null;
      return {
        assignment_reference: 'runtime-test-assignment',
        workspace_reference: workspace,
        consumer_reference: consumer,
        status: 'active',
      };
    },
  };
  const { audit, repositories } = createRepositories(client);
  return {
    audit,
    resolver: new PostgresAuthorizationResolver(authorizationEngine, {
      consumerRegistry,
      assignmentResolver,
      repositories,
    }),
  };
}

async function withPostgresFixture(
  test: (client: PoolClient) => Promise<void>,
): Promise<void> {
  const client = await getPool().connect();
  await client.query('BEGIN');
  try {
    const identity = await client.query(
      'SELECT user_id_core FROM identities WHERE user_id_core = $1 AND status = $2',
      [identityReference, 'active'],
    );
    if (identity.rowCount !== 1) {
      throw new Error(`Active PostgreSQL fixture identity ${identityReference} is required`);
    }

    const organizationMembership = await client.query(
      `UPDATE memberships SET role_references = $1::jsonb
       WHERE membership_reference = (
         SELECT membership_reference FROM memberships
         WHERE identity_reference = $2 AND organization_reference = $3 AND scope = 'organization'
         ORDER BY created_at LIMIT 1
       )
       RETURNING membership_reference`,
      [JSON.stringify([roleReference]), identityReference, organizationReference],
    );
    if (organizationMembership.rowCount !== 1) {
      throw new Error('PostgreSQL fixture organization membership is required');
    }

    const consumer = await client.query(
      `UPDATE consumers SET consumer_type = 'business'
       WHERE consumer_id = $1 AND status = 'active'
       RETURNING consumer_id`,
      [consumerReference],
    );
    if (consumer.rowCount !== 1) {
      throw new Error(`Active PostgreSQL fixture consumer ${consumerReference} is required`);
    }

    await client.query(
      `INSERT INTO memberships
        (membership_reference, identity_reference, organization_reference, workspace_reference,
         scope, role_references, status)
       VALUES ($1, $2, $3, $4, 'workspace', $5::jsonb, 'active')`,
      [
        `authorization-runtime-${randomUUID()}`,
        identityReference,
        organizationReference,
        workspaceReference,
        JSON.stringify([roleReference]),
      ],
    );
    await test(client);
  } finally {
    try {
      await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  }
}

describe('PostgreSQL authorization runtime flow', () => {
  beforeAll(() => {
    getPool({
      host: process.env.PG_HOST || 'localhost',
      port: Number.parseInt(process.env.PG_PORT || '5432', 10),
      database: process.env.PG_DATABASE || 'punto_cero_system',
      user: process.env.PG_USER || 'punto_cero_user',
      password: process.env.PG_PASSWORD || 'password123',
    });
  });

  afterAll(async () => {
    await closePool();
  });

  it('allows a request backed by PostgreSQL evidence and records grant and audit', async () => {
    await withPostgresFixture(async (client) => {
      const { resolver, audit } = createResolver(client);
      const decision = await resolver.authorize({
        identity_reference: identityReference,
        organization_reference: organizationReference,
        workspace_reference: workspaceReference,
        consumer_reference: consumerReference,
        capability_reference: capabilityReference,
      });

      expect(decision.decision).toBe('allowed');
      expect(decision.policy_id).toBe('authorization-runtime-certification');

      const grant = await client.query(
        'SELECT decision FROM grants WHERE consumer_reference = $1 ORDER BY created_at DESC LIMIT 1',
        [consumerReference],
      );
      expect(grant.rows[0]?.decision).toBe('ALLOW');

      const events = await audit.query({
        eventType: 'authorization',
        userIdCore: identityReference,
        organizationId: organizationReference,
        limit: 10,
      });
      expect(events.some((event) => event.metadata.decision === 'allowed')).toBe(true);
    });
  });

  it('denies an identity that does not exist', async () => {
    await withPostgresFixture(async (client) => {
      const { resolver } = createResolver(client);
      const decision = await resolver.authorize({
        identity_reference: `missing-${randomUUID()}`,
        organization_reference: organizationReference,
        workspace_reference: workspaceReference,
        consumer_reference: consumerReference,
        capability_reference: capabilityReference,
      });

      expect(decision.decision).toBe('denied');
      expect(decision.reason).toBe('Identity not found or not active');
    });
  });

  it('denies a capability not included in the organization license', async () => {
    await withPostgresFixture(async (client) => {
      const { resolver } = createResolver(client);
      const decision = await resolver.authorize({
        identity_reference: identityReference,
        organization_reference: organizationReference,
        workspace_reference: workspaceReference,
        consumer_reference: consumerReference,
        capability_reference: 'system.admin',
      });

      expect(decision.decision).toBe('denied');
      expect(decision.reason).toBe('Organization license does not include the capability');
    });
  });

  it('denies a consumer without an active PostgreSQL registration', async () => {
    await withPostgresFixture(async (client) => {
      const { resolver } = createResolver(client);
      const decision = await resolver.authorize({
        identity_reference: identityReference,
        organization_reference: organizationReference,
        workspace_reference: workspaceReference,
        consumer_reference: `missing-consumer-${randomUUID()}`,
        capability_reference: capabilityReference,
      });

      expect(decision.decision).toBe('denied');
      expect(decision.reason).toBe('Consumer not found or not active');
    });
  });

  it('denies when no workspace assignment is available', async () => {
    await withPostgresFixture(async (client) => {
      const registry = new DefaultConsumerRegistry();
      const dependencies = createRepositories(client);
      const resolver = new PostgresAuthorizationResolver(
        new AuthorizationEngine(registry),
        {
          consumerRegistry: registry,
          assignmentResolver: { async resolveAssignment() { return null; } },
          repositories: dependencies.repositories,
        },
      );
      const decision = await resolver.authorize({
        identity_reference: identityReference,
        organization_reference: organizationReference,
        workspace_reference: workspaceReference,
        consumer_reference: consumerReference,
        capability_reference: capabilityReference,
      });

      expect(decision.decision).toBe('denied');
      expect(decision.reason).toBe('Consumer is not assigned to the workspace');
    });
  });
});
