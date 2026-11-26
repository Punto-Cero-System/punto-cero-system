/**
 * Medical Events Publisher
 * Publisher de eventos del dominio médico.
 * Publica eventos a través del sistema de notificaciones del Core.
 * Reutiliza la estructura RuntimeNotification pero con semantics médicos.
 */

import { MedicalEventGenerated, MedicalEventType } from '../contracts/events/medical-event'
import { RuntimeNotification } from 'runtime-contracts'

/**
 * Publica un evento de diagnóstico médico
 */
export function publishDiagnosisEvent(event: MedicalEventGenerated): RuntimeNotification {
  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
  // En un sistema real, esto publicaría a un message broker / event bus
  console.log('[Medical Events] Diagnosis event published:', event.eventId, event.eventType)
  return notification
}

/**
 * Publica un evento de tratamiento médico
 */
export function publishTreatmentEvent(event: MedicalEventGenerated): RuntimeNotification {
  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
  console.log('[Medical Events] Treatment event published:', event.eventId, event.eventType)
  return notification
}

/**
 * Publica un evento de procedimiento médico
 */
export function publishProcedureEvent(event: MedicalEventGenerated): RuntimeNotification {
  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
  console.log('[Medical Events] Procedure event published:', event.eventId, event.eventType)
  return notification
}

/**
 * Publica cualquier evento médico
 */
export function publishMedicalEvent(event: MedicalEventGenerated): RuntimeNotification {
  const typeMap: Record<MedicalEventType, string> = {
    [MedicalEventType.DIAGNOSIS]: 'Diagnosis',
    [MedicalEventType.TREATMENT]: 'Treatment',
    [MedicalEventType.PROCEDURE]: 'Procedure',
    [MedicalEventType.OBSERVATION]: 'Observation',
    [MedicalEventType.ALERT]: 'Alert',
  }

  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }

  console.log(
    `[Medical Events] ${typeMap[event.eventType]} event published:`,
    event.eventId,
    event.eventType
  )
  return notification
}