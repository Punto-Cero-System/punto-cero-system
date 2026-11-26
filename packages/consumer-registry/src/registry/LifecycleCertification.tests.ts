// @fileoverview Punto Cero System - Consumer Registry Lifecycle & Certification Tests
import { ConsumerUniversal } from '../models/ConsumerUniversal';
import { DefaultConsumerRegistry } from './index';
import type { ConsumerStatus } from '../models/ConsumerStatus';
import type { CertificationStatus } from '../models/CertificationStatus';

describe('DefaultConsumerRegistry - Lifecycle & Certification', () => {
  let registry: DefaultConsumerRegistry;

  const consumer: ConsumerUniversal = {
    consumerId: 'consumer-business-001',
    consumerType: 'business',
    consumerName: 'Punto Cero Business',
    status: 'active',
    version: '0.1.0',
    registeredAt: '2026-11-02T00:00:00Z',
    capabilities: ['business.sales.view'],
  };

  beforeEach(() => {
    registry = new DefaultConsumerRegistry();
  });

  describe('updateConsumerLifecycleStatus', () => {
    it('should update consumer lifecycle status to CERTIFIED', async () => {
      await registry.registerConsumer(consumer);

      const result = await registry.updateConsumerLifecycleStatus(
        'consumer-business-001',
        'CERTIFIED'
      );

      expect(result).not.toBeNull();
      expect(result?.consumerStatus).toBe('CERTIFIED');
      expect(result?.consumerId).toBe('consumer-business-001');
    });

    it('should cycle through all lifecycle statuses', async () => {
      await registry.registerConsumer(consumer);

      const statuses: ConsumerStatus[] = [
        'DEVELOPMENT',
        'TESTING',
        'CERTIFIED',
        'PRODUCTION',
        'BLOCKED',
      ];

      for (const status of statuses) {
        const result = await registry.updateConsumerLifecycleStatus(
          'consumer-business-001',
          status
        );
        expect(result?.consumerStatus).toBe(status);
      }
    });

    it('should return null for non-existent consumer', async () => {
      const result = await registry.updateConsumerLifecycleStatus(
        'non-existent',
        'CERTIFIED'
      );

      expect(result).toBeNull();
    });
  });

  describe('setConsumerCertification', () => {
    const certification: CertificationStatus = {
      consumerId: 'consumer-business-001',
      status: 'CERTIFIED',
      checks: [
        { name: 'identity', passed: true },
        { name: 'context', passed: true },
        { name: 'capability', passed: true },
        { name: 'authorization', passed: true },
        { name: 'licensing', passed: true },
        { name: 'runtime', passed: true },
        { name: 'tests', passed: true },
      ],
      lastValidation: '2026-11-02T12:00:00Z',
    };

    it('should store certification for a consumer', async () => {
      await registry.registerConsumer(consumer);

      const result = await registry.setConsumerCertification(
        'consumer-business-001',
        certification
      );

      expect(result).not.toBeNull();
      expect(result?.certification).toEqual(certification);
      expect(result?.certification?.status).toBe('CERTIFIED');
    });

    it('should return null for non-existent consumer', async () => {
      const result = await registry.setConsumerCertification(
        'non-existent',
        certification
      );

      expect(result).toBeNull();
    });
  });

  describe('getConsumerCertification', () => {
    const certification: CertificationStatus = {
      consumerId: 'consumer-business-001',
      status: 'CERTIFIED',
      checks: [{ name: 'identity', passed: true }],
      lastValidation: '2026-11-02T12:00:00Z',
    };

    it('should return null when no certification stored', async () => {
      await registry.registerConsumer(consumer);

      const result = await registry.getConsumerCertification(
        'consumer-business-001'
      );

      expect(result).toBeNull();
    });

    it('should return stored certification', async () => {
      await registry.registerConsumer(consumer);
      await registry.setConsumerCertification('consumer-business-001', certification);

      const result = await registry.getConsumerCertification(
        'consumer-business-001'
      );

      expect(result).not.toBeNull();
      expect(result?.status).toBe('CERTIFIED');
      expect(result?.consumerId).toBe('consumer-business-001');
    });

    it('should return null for non-existent consumer', async () => {
      const result = await registry.getConsumerCertification('non-existent');

      expect(result).toBeNull();
    });
  });
});
