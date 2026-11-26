/**
 * System AI Events Publisher
 * Publisher de eventos del dominio system AI.
 * Publica eventos a través del sistema de notificaciones del Core.
 * Reutiliza la estructura RuntimeNotification pero con semantics de system AI.
 */

import { RuntimeNotification } from 'runtime-contracts'
import { SystemAIEventGenerated, SystemAIEventType } from '../contracts/events/system-ai-event'

/**
 * Publica un evento de entrenamiento system AI
 */
export function publishTrainingEvent(event: SystemAIEventGenerated): RuntimeNotification {
  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
  console.log('[System AI Events] Training event published:', event.eventId, event.eventType)
  return notification
}

/**
 * Publica un evento de inferencia system AI
 */
export function publishInferenceEvent(event: SystemAIEventGenerated): RuntimeNotification {
  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
  console.log('[System AI Events] Inference event published:', event.eventId, event.eventType)
  return notification
}

/**
 * Publica un evento de actualización de modelo system AI
 */
export function publishModelUpdateEvent(event: SystemAIEventGenerated): RuntimeNotification {
  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
  console.log('[System AI Events] Model Update event published:', event.eventId, event.eventType)
  return notification
}

/**
 * Publica un evento de monitoreo system AI
 */
export function publishMonitoringEvent(event: SystemAIEventGenerated): RuntimeNotification {
  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
  console.log('[System AI Events] Monitoring event published:', event.eventId, event.eventType)
  return notification
}

/**
 * Publica cualquier evento system AI
 */
export function publishSystemAIEvent(event: SystemAIEventGenerated): RuntimeNotification {
  const typeMap: Record<SystemAIEventType, string> = {
    [SystemAIEventType.TRAINING]: 'Training',
    [SystemAIEventType.INFERENCE]: 'Inference',
    [SystemAIEventType.MODEL_UPDATE]: 'Model Update',
    [SystemAIEventType.MONITORING]: 'Monitoring',
    [SystemAIEventType.ALERT]: 'Alert',
  }

  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }

  console.log(
    `[System AI Events] ${typeMap[event.eventType]} event published:`,
    event.eventId,
    event.eventType
  )
  return notification
}