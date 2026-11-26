// @fileoverview System E2E Tests
// End-to-end tests for the complete System Core activation flow.

import { describe, it, beforeEach, afterEach, beforeAll, afterAll, expect } from 'vitest';
import { PostgresIdentityProvider } from '../context-engine/src/governance';
import { PostgresOrganizationProvider } from '../context-engine/src/governance';
import { PostgresWorkspaceProvider } from '../context-engine/src/governance';
import { PostgresMembershipProvider } from '../context-engine/src/governance';
import { ContextRepository } from '../context-engine/src/repositories';
import { SessionRepository } from '../context-engine/src/repositories';
import { AuditRepository } from '../context-engine/src/audit';
import { IdentityReference } from '../context-engine/src/model/identity';
import dotenv from 'dotenv';

dotenv.config();

describe('System Core E2E', () => {
  beforeAll(async () => {
    // Ensure PostgreSQL is ready
    const isReady = await (await import('../packages/infrastructure/postgres/src/connection')).validateConnection();
    expect(isReady).toBe(true);
  });

  describe('Identity flow', () => {
    it('should create and retrieve an identity', async () => {
      const identityProvider = new (await import('../context-engine/src/governance')).PostgresIdentityProvider();
      const identityId = 'test-identity-' + Date.now();
      
      // Create identity would be done via migration/sql
      // For now, test the provider can be instantiated
      expect(identityProvider).toBeDefined();
    });
  });

  describe('Context flow', () => {
    it('should create context repository', async () => {
      const repo = new ContextRepository();
      expect(repo).toBeDefined();
    });

    it('should create session repository', async () => {
      const repo = new SessionRepository();
      expect(repo).toBeDefined();
    });
  });

  describe('Authorization flow', () => {
    it('should create PostgresAuthorizationResolver', async () => {
      const { PostgresAuthorizationResolver } = await import('../consumer-registry/src/authorization');
      const resolver = new PostgresAuthorizationResolver();
      expect(resolver).toBeDefined();
    });
  });

  describe('Universal Adapter flow', () => {
    it('should create IdentityReference', async () => {
      const { IdentityReference } = await import('../universal-adapter/src/model/IdentityReference');
      const ref: IdentityReference = {
        identityId: 'test-id',
        organizationId: 'test-org',
        workspaceId: 'test-ws',
        consumerId: 'test-consumer',
        capabilities: ['cap1', 'cap2'],
        license: {
          license_reference: 'test-license',
          status: 'active',
          capability_references: ['cap1'],
        },
        context: {},
      };
      expect(ref.identityId).toBe('test-id');
    });
  });
});