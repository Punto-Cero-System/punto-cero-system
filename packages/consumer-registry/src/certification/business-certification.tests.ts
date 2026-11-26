// @fileoverview Punto Cero System - Business Certification Evaluation Tests
import { evaluateBusinessCertification } from './business-certification';
import type { ConsumerUniversal } from '../models/ConsumerUniversal';
import { CertificationEngine } from './CertificationEngine';

describe('Business Certification Evaluation', () => {
  const businessConsumer: ConsumerUniversal = {
    consumerId: 'puntocero-business',
    consumerType: 'business',
    consumerName: 'Punto Cero Business',
    status: 'active',
    version: '0.1.0',
    registeredAt: '2026-11-02T00:00:00Z',
    capabilities: [
      'business.sales.view',
      'business.inventory.view',
      'business.cash.view',
    ],
    consumerStatus: 'DEVELOPMENT',
  };

  const checks = [
    { name: 'contracts', passed: true },
    { name: 'identity', passed: true },
    { name: 'context', passed: true },
    { name: 'capability', passed: true },
    { name: 'authorization', passed: false },
    { name: 'licensing', passed: false },
    { name: 'runtime', passed: false },
    { name: 'tests', passed: false },
  ];

  it('should evaluate Business consumer and return CertificationResult', () => {
    const result = evaluateBusinessCertification(businessConsumer);

    expect(result.consumerId).toBe('puntocero-business');
    expect(result.checks).toHaveLength(8);
    expect(result.passed).toBe(4);
    expect(result.total).toBe(8);
    expect(result.lastValidation).toBeDefined();
  });

  it('should mark Business as TESTING (not all checks pass)', () => {
    const result = evaluateBusinessCertification(businessConsumer);

    expect(result.status).toBe('TESTING');
  });

  it('should identify authorization, licensing, runtime, and tests as blockers', () => {
    const result = evaluateBusinessCertification(businessConsumer);

    expect(result.blockers).toContain('authorization');
    expect(result.blockers).toContain('licensing');
    expect(result.blockers).toContain('runtime');
    expect(result.blockers).toContain('tests');
    expect(result.blockers).toHaveLength(4);
  });

  it('should indicate contracts, identity, context, capability passed', () => {
    const result = evaluateBusinessCertification(businessConsumer);

    const passedChecks = result.checks.filter((c) => c.passed);
    expect(passedChecks.map((c) => c.name)).toEqual([
      'contracts',
      'identity',
      'context',
      'capability',
    ]);
  });

  it('should not allow Business to promote to PRODUCTION while blockers exist', () => {
    const engine = new CertificationEngine();
    const result = engine.evaluate(businessConsumer, checks);

    expect(engine.canPromoteToProduction(result)).toBe(false);
    expect(result.status).not.toBe('CERTIFIED');
    expect(result.blockers.length).toBeGreaterThan(0);
  });
});
