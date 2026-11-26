/**
 * Business Translators
 * Traductor Core <-> Consumer para el adaptador business.
 * Traduce requests y responses entre el formato Core y el formato business.
 * Reutiliza traductores base pero aplica transformations específicas de business.
 */

import { RuntimeRequest, RuntimeResponse } from 'runtime-contracts'
import { BusinessRequest, BusinessResponse, BusinessEventGenerated, BusinessEventType } from '../contracts'

/**
 * Traductor Core -> Consumer (Core a Business)
 * Convierte un RuntimeRequest core en un BusinessRequest con payloads específicos.
 */
export function translateCoreToBusinessRequest(coreRequest: RuntimeRequest): BusinessRequest {
  return {
    businessReference: coreRequest.request_id || 'business-ref-unknown',
    businessOperation: coreRequest.action || 'unknown_operation',
    organizationalContext: coreRequest.payload || {},
    operationalPayload: {
      ...coreRequest.payload,
      consumerType: 'business',
      translationLayer: 'core-to-business',
    },
  }
}

/**
 * Traductor Consumer -> Core (Business a Core)
 * Convierte un BusinessRequest en un RuntimeRequest con la estructura core.
 */
export function translateBusinessToCoreRequest(businessRequest: BusinessRequest): RuntimeRequest {
  return {
    id: businessRequest.businessReference || 'req-unknown',
    operation: businessRequest.businessOperation || 'unknown_operation',
    context: {
      consumerType: 'business',
      vertical: 'business',
    } as Record<string, unknown>,
    payload: {
      ...(businessRequest.operationalPayload || {}),
      consumerType: 'business',
    } as Record<string, unknown>,
  }
}

/**
 * Traductor Core -> Consumer Response (Core a Business)
 * Convierte un RuntimeResponse core en un BusinessResponse con semantics business.
 */
export function translateCoreToBusinessResponse(coreResponse: RuntimeResponse): BusinessResponse {
  return {
    businessReference: coreResponse.execution_id || 'business-ref-unknown',
    businessStatus: coreResponse.success ? 'success' : 'error',
    message: coreResponse.error || 'Operación completada',
    operationalData: coreResponse.authorization || {},
  }
}

/**
 * Traductor Consumer -> Core Response (Business a Core)
 * Convierte un BusinessResponse en un RuntimeResponse con la estructura core.
 */
export function translateBusinessToCoreResponse(businessResponse: BusinessResponse): RuntimeResponse {
  return {
    id: businessResponse.businessReference || 'exec-unknown',
    success: businessResponse.businessStatus === 'success',
    execution_state: businessResponse.businessStatus || 'completed',
    error: businessResponse.message || null,
    identity: businessResponse.operationalData
      ? { identity_reference: 'biz-org-ref', identity_state: 'active', verified: true }
      : null,
    context: businessResponse.operationalData
      ? { tenant: 'business', workspace: 'business-workspace', organization: 'biz-org', vertical: 'business', environment: 'production' }
      : null,
    authorization: businessResponse.operationalData,
    capability: businessResponse.operationalPayload
      ? { capability_reference: 'biz-cap-ref', state: 'resolved', allowed: true }
      : null,
    audit: undefined,
    notification: undefined,
  }
}

/**
 * Traductor de Eventos Business a Notifications Core
 * Convierte un BusinessEventGenerated en un RuntimeNotification core.
 */
export function translateBusinessEventToNotification(event: BusinessEventGenerated): RuntimeNotification {
  return {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
}

/**
 * Traductor de Notifications Core a Eventos Business
 * Convierte un RuntimeNotification core en un BusinessEventGenerated.
 */
export function translateNotificationToBusinessEvent(notification: RuntimeNotification): BusinessEventGenerated {
  return {
    eventId: notification.notification_reference || 'event-unknown',
    eventType: BusinessEventType.ORDER, // Default; se podría enricher
    executionReference: 'exec-unknown',
    organizationalContext: {},
    operationalPayload: {},
    state: notification.state || 'pending',
  }
}