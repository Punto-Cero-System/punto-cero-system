/**
 * Medical Translators
 * Traductor Core <-> Consumer para el adaptador médico.
 * Traduce requests y responses entre el formato Core y el formato médico.
 * Reutiliza traductores base pero aplica transformations específicas de medical.
 */

import { RuntimeRequest, RuntimeResponse } from 'runtime-contracts'
import { MedicalRequest, MedicalResponse, MedicalEventGenerated, MedicalEventType } from '../contracts'

/**
 * Traductor Core -> Consumer (Core a Medical)
 * Convierte un RuntimeRequest core en un MedicalRequest con payloads específicos.
 */
export function translateCoreToMedicalRequest(coreRequest: RuntimeRequest): MedicalRequest {
  return {
    medicalReference: coreRequest.request_id || 'med-ref-unknown',
    medicalOperation: coreRequest.action || 'unknown_operation',
    patientContext: coreRequest.payload || {},
    clinicalPayload: {
      ...coreRequest.payload,
      consumerType: 'medical',
      translationLayer: 'core-to-medical',
    },
  }
}

/**
 * Traductor Consumer -> Core (Medical a Core)
 * Convierte un MedicalRequest en un RuntimeRequest con la estructura core.
 */
export function translateMedicalToCoreRequest(medicalRequest: MedicalRequest): RuntimeRequest {
  return {
    id: medicalRequest.medicalReference || 'req-unknown',
    operation: medicalRequest.medicalOperation || 'unknown_operation',
    context: {
      consumerType: 'medical',
      vertical: 'medical',
    } as Record<string, unknown>,
    payload: {
      ...(medicalRequest.clinicalPayload || {}),
      consumerType: 'medical',
    } as Record<string, unknown>,
  }
}

/**
 * Traductor Core -> Consumer Response (Core a Medical)
 * Convierte un RuntimeResponse core en un MedicalResponse con semantics médicos.
 */
export function translateCoreToMedicalResponse(coreResponse: RuntimeResponse): MedicalResponse {
  return {
    medicalReference: coreResponse.execution_id || 'med-ref-unknown',
    medicalStatus: coreResponse.success ? 'success' : 'error',
    message: coreResponse.error || 'Operación completada',
    clinicalData: coreResponse.authorization || {},
  }
}

/**
 * Traductor Consumer -> Core Response (Medical a Core)
 * Convierte un MedicalResponse en un RuntimeResponse con la estructura core.
 */
export function translateMedicalToCoreResponse(medicalResponse: MedicalResponse): RuntimeResponse {
  return {
    id: medicalResponse.medicalReference || 'exec-unknown',
    success: medicalResponse.medicalStatus === 'success',
    execution_state: medicalResponse.medicalStatus || 'completed',
    error: medicalResponse.message || null,
    identity: medicalResponse.clinicalData
      ? { identity_reference: 'med-patient-ref', identity_state: 'active', verified: true }
      : null,
    context: medicalResponse.clinicalData
      ? { tenant: 'medical', workspace: 'medical-workspace', organization: 'medical-org', vertical: 'medical', environment: 'production' }
      : null,
    authorization: medicalResponse.clinicalData,
    capability: medicalResponse.clinicalPayload
      ? { capability_reference: 'med-cap-ref', state: 'resolved', allowed: true }
      : null,
    audit: undefined,
    notification: undefined,
  }
}

/**
 * Traductor de Eventos Médicos a Notifications Core
 * Convierte un MedicalEventGenerated en un RuntimeNotification core.
 */
export function translateMedicalEventToNotification(event: MedicalEventGenerated): RuntimeNotification {
  return {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
}

/**
 * Traductor de Notifications Core a Eventos Médicos
 * Convierte un RuntimeNotification core en un MedicalEventGenerated.
 */
export function translateNotificationToMedicalEvent(notification: RuntimeNotification): MedicalEventGenerated {
  return {
    eventId: notification.notification_reference || 'event-unknown',
    eventType: MedicalEventType.OBSERVATION, // Default; se podría enricher
    executionReference: 'exec-unknown',
    patientContext: {},
    clinicalPayload: {},
    state: notification.state || 'pending',
  }
}