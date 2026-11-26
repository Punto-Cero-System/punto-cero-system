// @fileoverview Punto Cero System - Certification Engine Tests
import { CertificationEngine } from '../certification/CertificationEngine';
import type { ConsumerUniversal } from '../models/ConsumerUniversal';
import type { CertificationCheck } from '../models/CertificationStatus';

describe('CertificationEngine', () => {
  const engine = new CertificationEngine();

  const consumer: ConsumerUniversal = {
    consumerId: 'consumer-business-001',
    consumerType: 'business',
    consumerName: 'Punto Cero Business',
    status: 'active',
    version: '0.1.0',
    registeredAt: '2026-11-02T00:00:00Z',
    capabilities: ['business.sales.view'],
    consumerStatus: 'DEVELOPMENT',
  };

  describe('evaluate', () => {
    it('should return CERTIFIED when all checks pass', () => {
      const checks: CertificationCheck[] = [
        { name: 'identity', passed: true, details: 'identity resolved' },
        { name: 'context', passed: true, details: 'context valid' },
        { name: 'capability', passed: true, details: 'capability available' },
        { name: 'authorization', passed: true, details: 'authorization allowed' },
        { name: 'licensing', passed: true, details: 'license active' },
        { name: 'runtime', passed: true, details: 'runtime ready' },
        { name: 'tests', passed: true, details: 'tests passing' },
      ];

      const result = engine.evaluate(consumer, checks);

      expect(result.status).toBe('CERTIFIED');
      expect(result.consumerId).toBe('consumer-business-001');
      expect(result.passed).toBe(7);
      expect(result.total).toBe(7);
      expect(result.blockers).toEqual([]);
      expect(result.lastValidation).toBeDefined();
    });

    it('should return TESTING when some checks pass', () => {
      const checks: CertificationCheck[] = [
        { name: 'identity', passed: true },
        { name: 'context', passed: true },
        { name: 'capability', passed: true },
        { name: 'authorization', passed: false, details: 'fail-closed' },
        { name: 'runtime', passed: false, details: 'no bridge' },
      ];

      const result = engine.evaluate(consumer, checks);

      expect(result.status).toBe('TESTING');
      expect(result.passed).toBe(3);
      expect(result.total).toBe(5);
      expect(result.blockers).toContain('authorization');
      expect(result.blockers).toContain('runtime');
    });

    it('should return DEVELOPMENT when no checks pass', () => {
      const checks: CertificationCheck[] = [
        { name: 'identity', passed: false },
        { name: 'context', passed: false },
      ];

      const result = engine.evaluate(consumer, checks);

      expect(result.status).toBe('DEVELOPMENT');
      expect(result.passed).toBe(0);
      expect(result.total).toBe(2);
      expect(result.blockers).toEqual(['identity', 'context']);
    });

    it('should return BLOCKED when blocked check fails', () => {
      const checks: CertificationCheck[] = [
        { name: 'identity', passed: true },
        { name: 'authorization', passed: false, details: 'blocked by policy' },
        { name: 'blocked', passed: false, details: 'consumer blocked' },
      ];

      const result = engine.evaluate(consumer, checks);

      expect(result.status).toBe('BLOCKED');
      expect(result.blockers).toContain('blocked');
    });

    it('should return DEVELOPMENT when no checks provided', () => {
      const result = engine.evaluate(consumer, []);

      expect(result.status).toBe('DEVELOPMENT');
      expect(result.passed).toBe(0);
      expect(result.total).toBe(0);
    });
  });

  describe('toStatus', () => {
    it('should convert CertificationResult to CertificationStatus', () => {
      const checks: CertificationCheck[] = [
        { name: 'identity', passed: true },
        { name: 'authorization', passed: false },
      ];

      const result = engine.evaluate(consumer, checks);
      const status = engine.toStatus(result);

      expect(status.consumerId).toBe('consumer-business-001');
      expect(status.status).toBe('TESTING');
      expect(status.checks).toHaveLength(2);
      expect(status.lastValidation).toBeDefined();
    });
  });

  describe('canPromoteToProduction', () => {
    it('should return true when CERTIFIED with no blockers', () => {
      const checks: CertificationCheck[] = [
        { name: 'identity', passed: true },
        { name: 'authorization', passed: true },
      ];

      const result = engine.evaluate(consumer, checks);

      expect(engine.canPromoteToProduction(result)).toBe(true);
    });

    it('should return false when not CERTIFIED', () => {
      const checks: CertificationCheck[] = [
        { name: 'identity', passed: true },
        { name: 'authorization', passed: false },
      ];

      const result = engine.evaluate(consumer, checks);

      expect(engine.canPromoteToProduction(result)).toBe(false);
    });

    it('should return false when CERTIFIED but has blockers', () => {
      const checks: CertificationCheck[] = [
        { name: 'identity', passed: true },
        { name: 'authorization', passed: true },
        { name: 'blocked', passed: false },
      ];

      const result = engine.evaluate(consumer, checks);

      expect(engine.canPromoteToProduction(result)).toBe(false);
      expect(result.status).toBe('BLOCKED');
    });
  });
});
