import { AuthorizationEngine } from './AuthorizationEngine';
import { DefaultConsumerRegistry } from '../registry';
import type { ConsumerUniversal } from '../models/ConsumerUniversal';
import type { CoreAuthorizationInput } from './AuthorizationEngine';

describe('AuthorizationEngine', () => {
  let registry: DefaultConsumerRegistry;
  let engine: AuthorizationEngine;

  const businessConsumer: ConsumerUniversal = {
    consumerId: 'puntocero-business',
    consumerType: 'business',
    consumerName: 'Punto Cero Business',
    status: 'active',
    version: '0.1.0',
    registeredAt: '2026-11-02T00:00:00Z',
    capabilities: ['business.sales.view'],
    consumerStatus: 'DEVELOPMENT',
  };

  const coreEvidence: CoreAuthorizationInput = {
    request: {
      request_id: 'req-001',
      identity_reference: 'identity-001',
      organization_reference: 'org-001',
      workspace_reference: 'workspace-001',
      consumer_reference: 'puntocero-business',
      capability_reference: 'business.sales.view',
      action: 'view',
      payload: {},
      timestamp: '2026-11-02T00:00:00Z',
    },
    identity: {
      identity_reference: 'identity-001',
      provider_reference: 'oidc:test-provider',
      status: 'active',
    },
    organization: {
      organization_reference: 'org-001',
      owner_reference: 'identity-001',
      status: 'active',
    },
    workspace: {
      workspace_reference: 'workspace-001',
      organization_reference: 'org-001',
      status: 'active',
    },
    organization_membership: {
      membership_reference: 'membership-org-001',
      identity_reference: 'identity-001',
      organization_reference: 'org-001',
      scope: 'organization',
      role_references: ['role-reader'],
      status: 'active',
    },
    workspace_membership: {
      membership_reference: 'membership-workspace-001',
      identity_reference: 'identity-001',
      organization_reference: 'org-001',
      workspace_reference: 'workspace-001',
      scope: 'workspace',
      role_references: ['role-reader'],
      status: 'active',
    },
    license: {
      license_reference: 'license-org-001',
      organization_reference: 'org-001',
      status: 'active',
      capability_references: ['business.sales.view'],
    },
    entitlement: {
      entitlement_reference: 'entitlement-001',
      workspace_reference: 'workspace-001',
      capability_reference: 'business.sales.view',
      license_reference: 'license-org-001',
      limits: {},
      status: 'active',
    },
    assignment: {
      assignment_reference: 'assignment-001',
      workspace_reference: 'workspace-001',
      consumer_reference: 'puntocero-business',
      status: 'active',
    },
  };

  beforeEach(() => {
    registry = new DefaultConsumerRegistry();
    engine = new AuthorizationEngine(
      registry,
      [{
        policy_reference: 'policy-business-reader',
        effect: 'ALLOW',
        consumer_reference: 'puntocero-business',
        capability_reference: 'business.sales.view',
        action: 'view',
        membership_scope: 'workspace',
        role_references: ['role-reader'],
      }],
      () => new Date('2026-11-02T00:00:00Z'),
    );
  });

  it('allows only when all Core evidence and an explicit policy match', async () => {
    await registry.registerConsumer(businessConsumer);
    const result = await engine.authorizeCore(coreEvidence);
    expect(result.decision).toBe('allowed');
    expect(result.policyId).toBe('policy-business-reader');
  });

  it('denies when no explicit policy matches', async () => {
    await registry.registerConsumer(businessConsumer);
    const noPolicyEngine = new AuthorizationEngine(registry, [], () => new Date('2026-11-02T00:00:00Z'));
    const result = await noPolicyEngine.authorizeCore(coreEvidence);
    expect(result.decision).toBe('denied');
    expect(result.policyId).toBe('no-matching-core-policy');
  });

  it('denies requests using the old adapter evidence shape', async () => {
    await registry.registerConsumer(businessConsumer);
    const result = await engine.authorize({
      consumerId: 'puntocero-business',
      capability: 'business.sales.view',
      context: { contextId: 'ctx-001' },
      identity: { identityId: 'user-001' },
    });
    expect(result.decision).toBe('denied');
    expect(result.policyId).toBe('core-evidence-required');
  });
});