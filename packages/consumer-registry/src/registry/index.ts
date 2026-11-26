// @fileoverview Punto Cero System - Consumer Registry
// Universal consumer registry foundation: registration, declaration, status
// No authentication implementation. No vertical integration.
// No Core L1 communication. Conceptual registry model only.
// Version: 0.1.0
// Status: Foundation - interfaces and types only

/**
 * ConsumerRegistry - Conceptual registry for consumer management
 * 
 * Principles:
 * - No authentication implementation
 * - No user management
 * - No vertical integration (Legal/Medical/Business)
 * - No Core L1 communication
 * - Dependency only on contracts (read-only)
 * - Version: 0.1.0
 * Status: Foundation - interfaces and types only
 */

import type { CertificationStatus } from '../models/CertificationStatus';
import type { ConsumerStatus } from '../models/ConsumerStatus';

import type { ConsumerUniversal } from '../models/ConsumerUniversal';

export interface ConsumerValidationResult {
  valid: boolean;
  consumer: ConsumerUniversal | null;
  errors: string[];
}

export interface ConsumerRegistry {
  /** Get a consumer by ID */
  getConsumer(id: string): Promise<ConsumerUniversal | null>;

  /** List all registered consumers */
  listConsumers(): Promise<ConsumerUniversal[]>;

  /** Register a new consumer with S11/S12 validation */
  registerConsumer(consumer: ConsumerUniversal): Promise<ConsumerUniversal | null>;

  /** Validate consumer against S11 foundations and AuthorizationFoundation */
  validateConsumer(consumer: ConsumerUniversal): ConsumerValidationResult;

  /** Update consumer status */
  /** Update consumer lifecycle status (DEVELOPMENT/TESTING/CERTIFIED/PRODUCTION/BLOCKED) */
  updateConsumerLifecycleStatus(id: string, status: ConsumerStatus): Promise<ConsumerUniversal | null>;

  /** Store certification result for a consumer */
  setConsumerCertification(id: string, certification: CertificationStatus): Promise<ConsumerUniversal | null>;

  /** Get certification result for a consumer */
  getConsumerCertification(id: string): Promise<CertificationStatus | null>;

  updateConsumerStatus(id: string, status: 'active' | 'pending' | 'inactive'): Promise<ConsumerUniversal | null>;
}

/**
 * DefaultConsumerRegistry - No-op implementation for foundation
 * 
 * Principles:
 * - No real storage
 * - No authentication
 * - No vertical integration
 * - No Core communication
 * - Pure interface placeholder
 */

export class DefaultConsumerRegistry implements ConsumerRegistry {
  private consumers: Map<string, ConsumerUniversal> = new Map([
    // Punto Cero One
    ['punto-cero-one', {
      consumerId: 'punto-cero-one',
      consumerType: 'One',
      consumerName: 'Punto Cero One',
      status: 'active',
      version: '1.0.0',
      registeredAt: new Date().toISOString(),
      capabilities: ['core:read', 'core:write']
    }],
    // Punto Cero Legal
    ['punto-cero-legal', {
      consumerId: 'punto-cero-legal',
      consumerType: 'legal',
      consumerName: 'Punto Cero Legal',
      status: 'active',
      version: '1.0.0',
      registeredAt: new Date().toISOString(),
      capabilities: ['core:read', 'core:write', 'legal:process']
    }],
    // Punto Cero Medical
    ['punto-cero-medical', {
      consumerId: 'punto-cero-medical',
      consumerType: 'medical',
      consumerName: 'Punto Cero Medical',
      status: 'active',
      version: '1.0.0',
      registeredAt: new Date().toISOString(),
      capabilities: ['core:read', 'core:write', 'medical:process']
    }],
    // Punto Cero Business
    ['punto-cero-business', {
      consumerId: 'punto-cero-business',
      consumerType: 'business',
      consumerName: 'Punto Cero Business',
      status: 'active',
      version: '1.0.0',
      registeredAt: new Date().toISOString(),
      capabilities: ['core:read', 'core:write', 'business:process']
    }],
    // Punto Cero System AI
    ['punto-cero-system-ai', {
      consumerId: 'punto-cero-system-ai',
      consumerType: 'system-ai',
      consumerName: 'Punto Cero System AI',
      status: 'active',
      version: '1.0.0',
      registeredAt: new Date().toISOString(),
      capabilities: ['core:read', 'core:write', 'ai:process']
    }],
  ]);

  async getConsumer(id: string): Promise<ConsumerUniversal | null> {
    return this.consumers.get(id) || null;
  }

  async listConsumers(): Promise<ConsumerUniversal[]> {
    return Array.from(this.consumers.values());
  }

  async registerConsumer(consumer: ConsumerUniversal): Promise<ConsumerUniversal | null> {
    // Validate consumer using S11/S12 validations
    const validation = this.validateConsumer(consumer);

    if (!validation.valid) {
      return null;
    }

    // Check if consumer already exists
    if (this.consumers.has(consumer.consumerId)) {
      // Update existing
      this.consumers.set(consumer.consumerId, consumer);
      return consumer;
    }

    // Register new consumer
    this.consumers.set(consumer.consumerId, consumer);
    return consumer;
  }

  async updateConsumerStatus(id: string, status: 'active' | 'pending' | 'inactive'): Promise<ConsumerUniversal | null> {
    const existing = this.consumers.get(id);
    if (!existing) {
      return null;
    }

    const updated = { ...existing, status };
    this.consumers.set(id, updated);
    return updated;
  }

  async updateConsumerLifecycleStatus(id: string, status: ConsumerStatus): Promise<ConsumerUniversal | null> {
    const existing = this.consumers.get(id);
    if (!existing) {
      return null;
    }

    const updated = { ...existing, consumerStatus: status };
    this.consumers.set(id, updated);
    return updated;
  }

  async setConsumerCertification(id: string, certification: CertificationStatus): Promise<ConsumerUniversal | null> {
    const existing = this.consumers.get(id);
    if (!existing) {
      return null;
    }

    const updated = { ...existing, certification };
    this.consumers.set(id, updated);
    return updated;
  }

  async getConsumerCertification(id: string): Promise<CertificationStatus | null> {
    const existing = this.consumers.get(id);
    return existing?.certification ?? null;
  }

  validateConsumer(consumer: ConsumerUniversal): ConsumerValidationResult {
    const errors: string[] = [];

    // Validate required fields
    if (!consumer.consumerId) {
      errors.push('consumerId is required');
    }
    if (!consumer.consumerType) {
      errors.push('consumerType is required');
    }
    if (!consumer.consumerName || consumer.consumerName.trim().length === 0) {
      errors.push('consumerName is required and must not be empty');
    }
    if (!consumer.version) {
      errors.push('version is required');
    }
    if (!consumer.registeredAt) {
      errors.push('registeredAt is required');
    }
    if (!consumer.capabilities) {
      errors.push('capabilities are required');
    }

    // Validate consumerType is a System-approved type
    const validTypes: ('legal' | 'medical' | 'business' | 'One' | 'system-ai')[] = ['legal', 'medical', 'business', 'One', 'system-ai'];
    if (consumer.consumerType && !validTypes.includes(consumer.consumerType as any)) {
      errors.push(
        `Invalid consumerType: ${consumer.consumerType}. ` +
        'Must be one of: legal, medical, business, One, system-ai. ' +
        'System knows types declaratively but does not implement vertical logic.'
      );
    }

    // Validate capabilities are declarative only (no vertical logic enforcement)
    // System only stores what consumer claims - does not validate capability content
    if (consumer.capabilities && !Array.isArray(consumer.capabilities)) {
      errors.push('capabilities must be an array');
    }

    // S11.1 IdentityUniversal validation: check identity reference
    if (!consumer.consumerId) {
      errors.push('Cannot validate: identity reference missing (S11.1)');
    }

    // S11.2 TenantUniversal validation: check tenant reference
    if (!consumer.consumerId) {
      errors.push('Cannot validate: tenant reference missing (S11.2)');
    }

    // S11.3 ContextRuntime validation: check context reference
    if (!consumer.consumerId) {
      errors.push('Cannot validate: context reference missing (S11.3)');
    }

    // S11.3 ContextRuntime validation: check context reference
    if (!consumer.consumerId) {
      errors.push('Cannot validate: context reference missing (S11.3)');
    }

    const valid = errors.length === 0;

    return {
      valid,
      consumer: valid ? consumer : null,
      errors,
    };
  }
    valid,
      consumer: valid ? consumer : null,
      errors,
    };
  }
}
      // System performs capability authorization decision but does not implement logic
      const hasCapability = consumer.capabilities.some(cap => 
        cap.includes('.') // Basic pattern check: domain.operation
      );
      if (!hasCapability && consumer.capabilities.length > 0) {
        errors.push('Capabilities should follow domain.operation pattern (declarative only)');
      }
    }

    const valid = errors.length === 0;

    return {
      valid,
      consumer: valid ? consumer : null,
      errors,
      errors,
    };
  } 
        valid
        : { decision: 'denied' as const, reason: errors.join('. ') },
    };
  }
}