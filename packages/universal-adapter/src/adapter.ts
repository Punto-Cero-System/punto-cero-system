/**
 * @fileoverview Punto Cero System - Universal Adapter Implementation S14
 * Universal Adapter: Frontera oficial entre System Core y consumidores L2
 * No implementa lógica vertical. Solo validación, routing y normalización.
 * Version: 0.1.0
 * Status: S14 - Universal Adapter implementation
 */

import { AdapterRequest, AdapterResponse } from './models/AdapterModels';

export class UniversalAdapter {
  private initialized: boolean = false;

  constructor() {
  }

  async initialize(): Promise<void> {
    this.initialized = true;
  }

  async validateConsumer(_consumerId: string, _consumerType: 'legal' | 'medical' | 'business' | 'One'): Promise<boolean> {
    if (!this.initialized) await this.initialize();
    return false;
  }

  async validateContext(contextId: string): Promise<boolean> {
    if (!this.initialized) await this.initialize();
    return !!contextId && contextId.trim().length > 0;
  }

  async checkAuthorization(_consumerId: string, _capability: string): Promise<{ decision: 'allowed' | 'denied'; reason: string }> {
    if (!this.initialized) await this.initialize();
    return { decision: 'denied', reason: 'Authorization not configured' };
  }

  async executeCapability(request: AdapterRequest): Promise<AdapterResponse> {
    if (!this.initialized) await this.initialize();

    // Step 1: Validate consumer
    const consumerValid = await this.validateConsumer(request.consumerId, request.consumerType);
    if (!consumerValid) {
      return {
        success: false,
        requestId: request.requestId,
        consumerId: request.consumerId,
        capability: request.capability,
        error: 'Consumer validation failed',
        authorization: { decision: 'denied', reason: 'Invalid consumer' },
        timestamp: new Date().toISOString()
      };
    }

    // Step 2: Validate context
    const contextValid = await this.validateContext(request.contextId);
    if (!contextValid) {
      return {
        success: false,
        requestId: request.requestId,
        consumerId: request.consumerId,
        capability: request.capability,
        error: 'Context validation failed',
        authorization: { decision: 'denied', reason: 'Invalid context' },
        timestamp: new Date().toISOString()
      };
    }

    // Step 3: Check authorization
    const authResult = await this.checkAuthorization(request.consumerId, request.capability);
    if (authResult.decision !== 'allowed') {
      return {
        success: false,
        requestId: request.requestId,
        consumerId: request.consumerId,
        capability: request.capability,
        error: authResult.reason,
        authorization: authResult,
        timestamp: new Date().toISOString()
      };
    }

    // Step 4: Execute capability routing (opaque payload, no business interpretation)
    return {
      success: true,
      requestId: request.requestId,
      consumerId: request.consumerId,
      capability: request.capability,
      data: { routed: true, payloadType: typeof request.payload },
      authorization: { decision: 'allowed', reason: 'Capability executed successfully' },
      timestamp: new Date().toISOString()
    };
  }

  normalizeResponse(response: any): AdapterResponse {
    return {
      success: response.success ?? false,
      requestId: response.requestId || '',
      consumerId: response.consumerId || '',
      capability: response.capability || '',
      data: response.data,
      error: response.error,
      authorization: response.authorization || { decision: 'denied', reason: 'Unknown error' },
      timestamp: response.timestamp || new Date().toISOString()
    };
  }
}