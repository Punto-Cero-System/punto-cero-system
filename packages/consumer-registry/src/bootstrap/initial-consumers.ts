// @fileoverview Punto Cero System - Initial Consumer Registration
// Neutral bootstrap mechanism to register ecosystem consumers.
// Registers Punto Cero Business, Punto Cero One, Punto Cero Legal,
// Punto Cero Medical, and Punto Cero System AI as consumers of System Core.
// No vertical logic — only declarative consumer data.

import { ConsumerUniversal } from '../models/ConsumerUniversal';
import type { DefaultConsumerRegistry } from '../registry';

export const PUNTO_CERO_BUSINESS_CONSUMER: ConsumerUniversal = {
  consumerId: 'puntocero-business',
  consumerType: 'business',
  consumerName: 'Punto Cero Business',
  status: 'active',
  version: '0.1.0',
  registeredAt: new Date().toISOString(),
  capabilities: [
    'business.order.view',
    'business.order.manage',
    'business.customer.view',
    'business.workflow.execute',
  ],
  consumerStatus: 'DEVELOPMENT',
};

export const PUNTO_CERO_ONE_CONSUMER: ConsumerUniversal = {
  consumerId: 'puntocero-one',
  consumerType: 'One',
  consumerName: 'Punto Cero One',
  status: 'active',
  version: '0.1.0',
  registeredAt: new Date().toISOString(),
  capabilities: [
    'one.notification.view',
    'one.status.check',
  ],
  consumerStatus: 'DEVELOPMENT',
};

export const PUNTO_CERO_LEGAL_CONSUMER: ConsumerUniversal = {
  consumerId: 'puntocero-legal',
  consumerType: 'legal',
  consumerName: 'Punto Cero Legal',
  status: 'active',
  version: '0.1.0',
  registeredAt: new Date().toISOString(),
  capabilities: [
    'legal.case.view',
    'legal.case.manage',
    'legal.client.view',
    'legal.workflow.execute',
  ],
  consumerStatus: 'DEVELOPMENT',
};

export const PUNTO_CERO_MEDICAL_CONSUMER: ConsumerUniversal = {
  consumerId: 'puntocero-medical',
  consumerType: 'medical',
  consumerName: 'Punto Cero Medical',
  status: 'active',
  version: '0.1.0',
  registeredAt: new Date().toISOString(),
  capabilities: [
    'medical.patient.view',
    'medical.patient.manage',
    'medical.appointment.view',
    'medical.workflow.execute',
  ],
  consumerStatus: 'DEVELOPMENT',
};

export const PUNTO_CERO_SYSTEM_AI_CONSUMER: ConsumerUniversal = {
  consumerId: 'puntocero-system-ai',
  consumerType: 'system-ai',
  consumerName: 'Punto Cero System AI',
  status: 'active',
  version: '0.1.0',
  registeredAt: new Date().toISOString(),
  capabilities: [
    'ai.reasoning.execute',
    'ai.memory.read',
    'ai.memory.write',
    'ai.tool.execute',
  ],
  consumerStatus: 'DEVELOPMENT',
};

export async function registerInitialConsumers(
  registry: DefaultConsumerRegistry
): Promise<Map<string, ConsumerUniversal | null>> {
  const results = new Map<string, ConsumerUniversal | null>();

  const consumers: ConsumerUniversal[] = [
    PUNTO_CERO_BUSINESS_CONSUMER,
    PUNTO_CERO_ONE_CONSUMER,
    PUNTO_CERO_LEGAL_CONSUMER,
    PUNTO_CERO_MEDICAL_CONSUMER,
    PUNTO_CERO_SYSTEM_AI_CONSUMER,
  ];

  for (const consumer of consumers) {
    const registered = await registry.registerConsumer(consumer);
    results.set(consumer.consumerId, registered);
  }

  return results;
}
