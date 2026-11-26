/* Business Adapter - Events Tests
 * Tests para el publisher de eventos business.
 * Reutiliza RuntimeNotification sin modificarlo.
 */

import { RuntimeNotification } from 'runtime-contracts'
import { publishOrderEvent, publishTransactionEvent, publishFulfillmentEvent, publishNotificationEvent, publishBusinessEvent } from '../../../../src/events/business-events'
import { BusinessEventGenerated, BusinessEventType } from '../../../../src/contracts/events/business-event'

describe('Business Adapter - Events', () => {
  const orderEvent: BusinessEventGenerated = {
    eventId: 'evt-order-001',
    eventType: BusinessEventType.ORDER,
    executionReference: 'exec-001',
    organizationalContext: { orgId: 'ORG-001' },
    operationalPayload: { item: 'widget' },
    state: 'processed',
  }

  const transactionEvent: BusinessEventGenerated = {
    eventId: 'evt-tx-001',
    eventType: BusinessEventType.TRANSACTION,
    executionReference: 'exec-002',
    organizationalContext: { orgId: 'ORG-002' },
    operationalPayload: { amount: 100 },
    state: 'pending',
  }

  const fulfillmentEvent: BusinessEventGenerated = {
    eventId: 'evt-ful-001',
    eventType: BusinessEventType.FULFILLMENT,
    executionReference: 'exec-003',
    organizationalContext: { orgId: 'ORG-001' },
    operationalPayload: { status: 'shipped' },
    state: 'error',
  }

  const notificationEvent: BusinessEventGenerated = {
    eventId: 'evt-notify-001',
    eventType: BusinessEventType.NOTIFICATION,
    executionReference: 'exec-004',
    organizationalContext: { orgId: 'ORG-001' },
    operationalPayload: { message: 'Test notification' },
    state: 'acknowledged',
  }

  describe('publishOrderEvent', () => {
    it('debe crear una notification con el eventId correcto', () => {
      const notification = publishOrderEvent(orderEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-order-001')
      expect(notification.state).toBe('processed')
    })
  })

  describe('publishTransactionEvent', () => {
    it('debe crear una notification con el eventId correcto', () => {
      const notification = publishTransactionEvent(transactionEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-tx-001')
      expect(notification.state).toBe('pending')
    })
  })

  describe('publishFulfillmentEvent', () => {
    it('debe crear una notification con el eventId correcto', () => {
      const notification = publishFulfillmentEvent(fulfillmentEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-ful-001')
      expect(notification.state).toBe('error')
    })
  })

  describe('publishNotificationEvent', () => {
    it('debe crear una notification con el eventId correcto', () => {
      const notification = publishNotificationEvent(notificationEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-notify-001')
      expect(notification.state).toBe('acknowledged')
    })
  })

  describe('publishBusinessEvent', () => {
    it('debe publicar evento de orden y retornar notification', () => {
      const notification = publishBusinessEvent(orderEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-order-001')
    })

    it('debe publicar evento de transacción', () => {
      const notification = publishBusinessEvent(transactionEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-tx-001')
    })

    it('debe publicar evento de cumplimiento', () => {
      const notification = publishBusinessEvent(fulfillmentEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-ful-001')
    })
  })
})