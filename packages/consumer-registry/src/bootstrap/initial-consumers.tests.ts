// @fileoverview Punto Cero System - Initial Consumer Registration Tests
import { DefaultConsumerRegistry } from '../registry';
import { PUNTO_CERO_BUSINESS_CONSUMER, registerInitialConsumers } from './initial-consumers';

describe('Initial Consumer Registration', () => {
  let registry: DefaultConsumerRegistry;

  beforeEach(() => {
    registry = new DefaultConsumerRegistry();
  });

  it('should register Punto Cero Business consumer', async () => {
    const results = await registerInitialConsumers(registry);

    expect(results.has('puntocero-business')).toBe(true);
    const registered = results.get('puntocero-business');
    expect(registered).not.toBeNull();
    expect(registered?.consumerId).toBe('puntocero-business');
    expect(registered?.consumerType).toBe('business');
    expect(registered?.consumerName).toBe('Punto Cero Business');
    expect(registered?.consumerStatus).toBe('DEVELOPMENT');
    expect(registered?.capabilities).toEqual([
      'business.sales.view',
      'business.inventory.view',
      'business.cash.view',
    ]);
  });

  it('should retrieve Business consumer by consumerId', async () => {
    await registerInitialConsumers(registry);

    const consumer = await registry.getConsumer('puntocero-business');

    expect(consumer).not.toBeNull();
    expect(consumer?.consumerId).toBe('puntocero-business');
    expect(consumer?.consumerType).toBe('business');
  });

  it('should list Business consumer among registered consumers', async () => {
    await registerInitialConsumers(registry);

    const consumers = await registry.listConsumers();

    expect(consumers.length).toBe(1);
    expect(consumers[0].consumerId).toBe('puntocero-business');
  });

  it('should not duplicate Business on re-registration', async () => {
    await registerInitialConsumers(registry);
    await registerInitialConsumers(registry);

    const consumers = await registry.listConsumers();
    expect(consumers.length).toBe(1);
  });

  it('should expose PUNTO_CERO_BUSINESS_CONSUMER constant', () => {
    expect(PUNTO_CERO_BUSINESS_CONSUMER.consumerId).toBe('puntocero-business');
    expect(PUNTO_CERO_BUSINESS_CONSUMER.consumerType).toBe('business');
    expect(PUNTO_CERO_BUSINESS_CONSUMER.consumerStatus).toBe('DEVELOPMENT');
    expect(Array.isArray(PUNTO_CERO_BUSINESS_CONSUMER.capabilities)).toBe(true);
  });
});
