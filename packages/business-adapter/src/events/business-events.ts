/**
 * Business Events Publisher
 * Publisher de eventos del dominio business.
 * Publica eventos a través del sistema de notificaciones del Core.
 * Reutiliza la estructura RuntimeNotification pero con semantics de business.
 */

import { RuntimeNotification } from 'runtime-contracts'
import { BusinessEventGenerated, BusinessEventType } from '../contracts/events/business-event'

/**
 * Publica un evento de orden business
 */
export function publishOrderEvent(event: BusinessEventGenerated): RuntimeNotification {
  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
  console.log('[Business Events] Order event published:', event.eventId, event.eventType)
  return notification
}

/**
 * Publica un evento de transacción business
 */
export function publishTransactionEvent(event: BusinessEventGenerated): RuntimeNotification {
  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
  console.log('[Business Events] Transaction event published:', event.eventId, event.eventType)
  return notification
}

/**
 * Publica un evento de cumplimiento business
 */
export function publishFulfillmentEvent(event: BusinessEventGenerated): RuntimeNotification {
  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
  console.log('[Business Events] Fulfillment event published:', event.eventId, event.eventType)
  return notification
}

/**
 * Publica un evento de notificación business
 */
export function publishNotificationEvent(event: BusinessEventGenerated): RuntimeNotification {
  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }
  console.log('[Business Events] Notification event published:', event.eventId, event.eventType)
  return notification
}

/**
 * Publica cualquier evento business
 */
export function publishBusinessEvent(event: BusinessEventGenerated): RuntimeNotification {
  const typeMap: Record<BusinessEventType, string> = {
    [BusinessEventType.ORDER]: 'Order',
    [BusinessEventType.TRANSACTION]: 'Transaction',
    [BusinessEventType.FULFILLMENT]: 'Fulfillment',
    [BusinessEventType.NOTIFICATION]: 'Notification',
    [BusinessEventType.ALERT]: 'Alert',
  }

  const notification: RuntimeNotification = {
    contract_version: '1.0.0',
    notification_reference: event.eventId,
    state: event.state,
  }

  console.log(
    `[Business Events] ${typeMap[event.eventType]} event published:`,
    event.eventId,
    event.eventType
  )
  return notification
}