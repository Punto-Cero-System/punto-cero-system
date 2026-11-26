/**
 * System AI Translators
 * Traductor Core <-> Consumer para el adaptador system AI.
 * Traduce requests y responses entre el formato Core y el formato system AI.
 * Reutiliza traductores base pero aplica transformations específicas de system AI.
 */

import { RuntimeRequest, RuntimeResponse } from 'runtime-contracts'
import { SystemAIRequest, SystemAIResponse, SystemAIEventGenerated, SystemAIEventType } from '../contracts'

/**
 * Traductor Core -> Consumer (Core a System AI)
 * Convierte un RuntimeRequest core en un SystemAIRequest con payloads específicos.
 */
export function translateCoreToSystemAIRequest(coreRequest: RuntimeRequest): SystemAIRequest {
  return {
    aiReference: coreRequest.request_id || 'ai-ref-unknown',
    aiOperation: coreRequest.action || 'unknown_operation',
    modelContext: coreRequest.payload || {},
    aiPayload: {
      ...coreRequest.payload,
      consumerType: 'system-ai',
      translationLayer: 'core-to-system-ai',
    },
  }
}

/**
 * Traductor Consumer -> Core (System AI a Core)
 * Convierte un SystemAIRequest en un RuntimeRequest con la estructura core.
 */
export function translateSystemAIToCoreRequest(systemAIRequest: SystemAIRequest): RuntimeRequest {
  return {
    id: systemAIRequest.aiReference || 'req-unknown',
    operation: systemAIRequest.aiOperation || 'unknown_operation',
    context: {
      consumerType: 'system-ai',
      vertical: 'system-ai',
    } as Record<string, unknown>,
    payload: {
      ...(systemAIRequest.aiPayload || {}),
      consumerType: 'system-ai',
    } as Record<string, unknown>,
  }
}

/**
 * Traductor Core -> Consumer Response (Core a System AI)
 * Convierte un RuntimeResponse core en un SystemAIResponse con semantics system AI.
 */
export function translateCoreToSystemAIResponse(coreResponse: RuntimeResponse): SystemAIResponse {
  return {
    aiReference: coreResponse.execution_id || 'ai-ref-unknown',
    aiStatus: coreResponse.success ? 'success' : 'error',
    message: coreResponse.error || 'Operación completada',
    aiData: coreResponse.authorization || {},
  }
}

/**
 * Traductor Consumer -> Core Response (System AI a Core)
 * Convierte un SystemAIResponse en un RuntimeResponse con la estructura core.
 */
export function translateSystemAIToCoreResponse(systemAIResponse: SystemAIResponse): RuntimeResponse {
  return {
    id: systemAIResponse.aiReference || 'exec-unknown',
    success: systemAIResponse.aiStatus === 'success',
    execution_state: systemAIResponse.aiStatus || 'completed',
    error: systemAIResponse.message || null,
    identity: systemAIResponse.aiData
      ? { identity_reference: 'ai-model-ref', identity_state: 'active', verified: true }
      : null,
    context: systemAIResponse.aiData
      ? { tenant: 'system-ai', workspace: 'system-ai-workspace', organization: 'ai-org', vertical: 'system-ai', environment: 'production' }
      : null,
    authorization: systemAIResponse.aiData,
    capability: systemAIResponse.aiPayload
      ? { capability_reference: 'ai-cap-ref', state: 'resolved', allowed: true }
      : null,
    audit: undefined,
    notification: undefined,
  }
}

/**
 * Traductor de Eventos System AI a Notifications Core
 * Convierte un SystemAIEventGenerated en un RuntimeNotification core.
 */
export function translateSystemAIEventToNotification(event: SystemAIEventGenerated): RuntimeNotification {
  return {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
}

/**
 * Traductor de Notifications Core a Eventos System AI
 * Convierte un RuntimeNotification core en un SystemAIEventGenerated.
 */
export function translateNotificationToSystemAIEvent(notification: RuntimeNotification): SystemAIEventGenerated {
  return {
    eventId: notification.notification_reference || 'event-unknown',
    eventType: SystemAIEventType.INFERENCE, // Default; se podría enricher
    executionReference: 'exec-unknown',
    modelContext: {},
    aiPayload: {},
    state: notification.state || 'pending',
  }
}