// @fileoverview Punto Cero System - Consumer Registry S13 Tests
import { beforeEach, describe, expect, it } from 'vitest';
import type { ConsumerUniversal } from './ConsumerUniversal';
import { createConsumerUniversal } from './createConsumerUniversal';
import { DefaultConsumerRegistry } from '../registry';

const buildConsumer = (overrides: Partial<ConsumerUniversal> = {}): ConsumerUniversal => ({
  consumerId: 'consumer-001',
  consumerType: 'legal',
  consumerName: 'LegalDocs',
  status: 'active',
  version: '0.1.0',
  registeredAt: '2026-10-23T10:00:00Z',
  capabilities: ['legal.documents'],
  ...overrides,
});

describe('S13 - ConsumerUniversal Model', () => {
  it('should create ConsumerUniversal with all required fields', () => {
    const consumer = buildConsumer();

    expect(consumer.consumerId).toBe('consumer-001');
    expect(consumer.consumerType).toBe('legal');
    expect(consumer.consumerName).toBe('LegalDocs');
    expect(consumer.status).toBe('active');
    expect(consumer.version).toBe('0.1.0');
    expect(consumer.registeredAt).toBe('2026-10-23T10:00:00Z');
    expect(consumer.capabilities).toEqual(['legal.documents']);
  });
});

describe('S13 - createConsumerUniversal Factory', () => {
  it('should create a ConsumerUniversal with legal type', () => {
    const consumer = createConsumerUniversal({
      consumerType: 'legal',
      consumerName: 'LegalDocs',
    });

    expect(consumer.consumerType).toBe('legal');
    expect(consumer.consumerName).toBe('LegalDocs');
    expect(consumer.consumerId).toBeDefined();
    expect(consumer.registeredAt).toBeDefined();
    expect(Array.isArray(consumer.capabilities)).toBe(true);
  });

  it('should create a ConsumerUniversal with medical type', () => {
    const consumer = createConsumerUniversal({
      consumerType: 'medical',
      consumerName: 'MedicalRecords',
      capabilities: ['medical.records'],
    });

    expect(consumer.consumerType).toBe('medical');
    expect(consumer.consumerName).toBe('MedicalRecords');
    expect(consumer.capabilities).toEqual(['medical.records']);
  });

  it('should reject an empty consumerName', () => {
    expect(() => createConsumerUniversal({
      consumerType: 'legal',
      consumerName: '',
    })).toThrow('consumerName is required and must not be empty');
  });
});

describe('S13 - ConsumerRegistry Service', () => {
  let registry: DefaultConsumerRegistry;

  beforeEach(() => {
    registry = new DefaultConsumerRegistry();
  });

  it('should register a valid consumer', async () => {
    const consumer = buildConsumer();

    const result = await registry.registerConsumer(consumer);

    expect(result).not.toBeNull();
    expect(result?.consumerId).toBe('consumer-001');
    expect(result?.consumerType).toBe('legal');
  });

  it('should reject invalid consumer registrations', async () => {
    const invalid = buildConsumer({
      consumerType: 'invalid_type' as any,
    });

    const result = await registry.registerConsumer(invalid);

    expect(result).toBeNull();
  });

  it('should validate a valid consumer', () => {
    const consumer = buildConsumer();

    const result = registry.validateConsumer(consumer);

    expect(result.valid).toBe(true);
    expect(result.consumer).not.toBeNull();
    expect(result.errors).toHaveLength(0);
    expect(result.authorization?.decision).toBe('allowed');
  });

  it('should invalidate a consumer with invalid consumerType', () => {
    const consumer = buildConsumer({
      consumerType: 'invalid_type' as any,
    });

    const result = registry.validateConsumer(consumer);

    expect(result.valid).toBe(false);
    expect(result.errors.some((error) => error.includes('Invalid consumerType'))).toBe(true);
    expect(result.authorization?.decision).toBe('denied');
  });

  it('should update consumer status to active', async () => {
    await registry.registerConsumer(buildConsumer({ status: 'pending' }));

    const result = await registry.updateConsumerStatus('consumer-001', 'active');

    expect(result).not.toBeNull();
    expect(result?.status).toBe('active');
  });

  it('should return null when updating non-existent consumer', async () => {
    const result = await registry.updateConsumerStatus('non-existent', 'active');

    expect(result).toBeNull();
  });

  it('should re-register and update existing consumer state', async () => {
    const original = buildConsumer();
    const updated = buildConsumer({
      consumerName: 'LegalDocsUpdated',
      status: 'pending',
      version: '0.2.0',
      capabilities: ['legal.documents', 'legal.filings'],
    });

    await registry.registerConsumer(original);
    const result = await registry.registerConsumer(updated);

    expect(result).not.toBeNull();
    expect(result?.consumerName).toBe('LegalDocsUpdated');
    expect(result?.status).toBe('pending');
    expect(result?.version).toBe('0.2.0');
    expect(result?.capabilities).toEqual(['legal.documents', 'legal.filings']);
  });

  it('should get a registered consumer by ID', async () => {
    await registry.registerConsumer(buildConsumer({ consumerId: 'consumer-002', consumerName: 'MedicalRecords', consumerType: 'medical' }));

    const result = await registry.getConsumer('consumer-002');

    expect(result).not.toBeNull();
    expect(result?.consumerId).toBe('consumer-002');
    expect(result?.consumerName).toBe('MedicalRecords');
  });

  it('should return null for non-existent consumer lookups', async () => {
    const result = await registry.getConsumer('non-existent');

    expect(result).toBeNull();
  });

  it('should list all registered consumers', async () => {
    await registry.registerConsumer(buildConsumer({ consumerId: 'consumer-001' }));
    await registry.registerConsumer(buildConsumer({ consumerId: 'consumer-002', consumerName: 'BusinessInv', consumerType: 'business' }));

    const result = await registry.listConsumers();

    expect(result).toHaveLength(2);
    expect(result.some((consumer) => consumer.consumerId === 'consumer-001')).toBe(true);
    expect(result.some((consumer) => consumer.consumerId === 'consumer-002')).toBe(true);
  });
});