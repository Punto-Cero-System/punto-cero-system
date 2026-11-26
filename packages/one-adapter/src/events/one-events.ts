/**
 * One Events Publisher
 * Publisher de eventos del dominio one.
 * Publica eventos a través del sistema de notificaciones del Core.
 * Reutiliza la estructura RuntimeNotification pero con semantics de one.
 */

import { RuntimeNotification } from 'runtime-contracts'
import { OneEventGenerated, OneEventType } from '../contracts/events/one-event'

/**
 * Publica un evento de despliegue one
 */
export function publishDeploymentEvent(event: OneEventGenerated): RuntimeNotification {
  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
  console.log('[One Events] Deployment event published:', event.eventId, event.eventType)
  return notification
}

/**
 * Publica un evento de activación one
 */
export function publishActivationEvent(event: OneEventGenerated): RuntimeNotification {
  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
  console.log('[One Events] Activation event published:', event.eventId, event.eventType)
  return notification
}

/**
 * Publica un evento de desactivación one
 */
export function publishDeactivationEvent(event: OneEventGenerated): RuntimeNotification {
  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
  console.log('[One Events] Deactivation event published:', event.eventId, event.eventType)
  return notification
}

/**
 * Publica un evento de monitoreo one
 */
export function publishMonitoringEvent(event: OneEventGenerated): RuntimeNotification {
  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
  console.log('[One Events] Monitoring event published:', event.eventId, event.eventType)
  return notification
}

/**
 * Publica cualquier evento one
 */
export function publishOneEvent(event: OneEventGenerated): RuntimeNotification {
  const typeMap: Record<OneEventType, string> = {
    [OneEventType.DEPLOYMENT]: 'Deployment',
    [OneEventType.ACTIVATION]: 'Activation',
    [OneEventType.DEACTIVATION]: 'Deactivation',
    [OneEventType.MONITORING]: 'Monitoring',
    [OneEventType.ALERT]: 'Alert',
  }

  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }

  console.log(
    `[One Events] ${typeMap[event.eventType]} event published:`,
    event.eventId,
    event.eventType
  )
  return notification
}