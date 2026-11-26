/**
 * @fileoverview Mapping layer between Adapter and Runtime Contracts (BLOQUE 9C)
 * Neutral translation. No business logic.
 */

import { AdapterRequest, AdapterResponse } from '../models/AdapterModels';
import { RuntimeRequest, RuntimeResponse } from 'punto-cero-runtime-contracts';

export function toRuntimeRequest(request: AdapterRequest): RuntimeRequest {
  return {
    contract_version: '1.0.0',
    request_id: request.requestId,
    consumer_id: request.consumerId,
    consumer_type: request.consumerType as 'legal' | 'medical' | 'business' | 'one',
    identity_reference: request.consumerId,
    capability_reference: request.capability,
    action: request.capability,
    payload: request.payload ?? {},
    timestamp: request.timestamp,
  };
}

export function toAdapterResponse(request: AdapterRequest, runtime: RuntimeResponse): AdapterResponse {
  return {
    success: runtime.success,
    requestId: request.requestId,
    consumerId: request.consumerId,
    capability: request.capability,
    data: runtime.capability ?? runtime.context ?? undefined,
    error: runtime.error ?? undefined,
    authorization: {
      decision: runtime.authorization?.decision === 'ALLOW' ? 'allowed' : 'denied',
      reason: runtime.authorization?.decision ?? 'unknown',
    },
    timestamp: new Date().toISOString(),
  };
}