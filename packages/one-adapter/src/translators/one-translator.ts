/**
 * One Translators
 * Traductor Core <-> Consumer para el adaptador One.
 * Traduce requests y responses entre el formato Core y el formato one.
 * Reutiliza traductores base pero aplica transformations específicas de one.
 */

import { RuntimeRequest, RuntimeResponse } from 'runtime-contracts'
import { OneRequest, OneResponse, OneEventGenerated, OneEventType } from '../contracts'

/**
 * Traductor Core -> Consumer (Core a One)
 * Convierte un RuntimeRequest core en un OneRequest con payloads específicos.
 */
export function translateCoreToOneRequest(coreRequest: RuntimeRequest): OneRequest {
  return {
    oneReference: coreRequest.request_id || 'one-ref-unknown',
    oneOperation: coreRequest.action || 'unknown_operation',
    userContext: coreRequest.payload || {},
    onePayload: {
      ...coreRequest.payload,
      consumerType: 'one',
      translationLayer: 'core-to-one',
    },
  }
}

/**
 * Traductor Consumer -> Core (One a Core)
 * Convierte un OneRequest en un RuntimeRequest con la estructura core.
 */
export function translateOneToCoreRequest(oneRequest: OneRequest): RuntimeRequest {
  return {
    id: oneRequest.oneReference || 'req-unknown',
    operation: oneRequest.oneOperation || 'unknown_operation',
    context: {
      consumerType: 'one',
      vertical: 'one',
    } as Record<string, unknown>,
    payload: {
      ...(oneRequest.onePayload || {}),
      consumerType: 'one',
    } as Record<string, unknown>,
  }
}

/**
 * Traductor Core -> Consumer Response (Core a One)
 * Convierte un RuntimeResponse core en un OneResponse con semantics one.
 */
export function translateCoreToOneResponse(coreResponse: RuntimeResponse): OneResponse {
  return {
    oneReference: coreResponse.execution_id || 'one-ref-unknown',
    oneStatus: coreResponse.success ? 'success' : 'error',
    message: coreResponse.error || 'Operación completada',
    oneData: coreResponse.authorization || {},
  }
}

/**
 * Traductor Consumer -> Core Response (One a Core)
 * Convierte un OneResponse en un RuntimeResponse con la estructura core.
 */
export function translateOneToCoreResponse(oneResponse: OneResponse): RuntimeResponse {
  return {
    id: oneResponse.oneReference || 'exec-unknown',
    success: oneResponse.oneStatus === 'success',
    execution_state: oneResponse.oneStatus || 'completed',
    error: oneResponse.message || null,
    identity: oneResponse.oneData
      ? { identity_reference: 'one-resource-ref', identity_state: 'active', verified: true }
      : null,
    context: oneResponse.oneData
      ? { tenant: 'one', workspace: 'one-workspace', organization: 'one-org', vertical: 'one', environment: 'production' }
      : null,
    authorization: oneResponse.oneData,
    capability: oneResponse.onePayload
      ? { capability_reference: 'one-cap-ref', state: 'resolved', allowed: true }
      : null,
    audit: undefined,
    notification: undefined,
  }
}

/**
 * Traductor de Eventos One a Notifications Core
 * Convierte un OneEventGenerated en un RuntimeNotification core.
 */
export function translateOneEventToNotification(event: OneEventGenerated): RuntimeNotification {
  return {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
}

/**
 * Traductor de Notifications Core a Eventos One
 * Convierte un RuntimeNotification core en un OneEventGenerated.
 */
export function translateNotificationToOneEvent(notification: RuntimeNotification): OneEventGenerated {
  return {
    eventId: notification.notification_reference || 'event-unknown',
    eventType: OneEventType.DEPLOYMENT, // Default; se podría enricher
    executionReference: 'exec-unknown',
    userContext: {},
    onePayload: {},
    state: notification.state || 'pending',
  }
}