/* One Adapter - Events Tests
 * Tests para el publisher de eventos one.
 * Reutiliza la estructura RuntimeNotification pero con semantics one.
 */

import { RuntimeNotification } from 'runtime-contracts'
import { publishDeploymentEvent, publishActivationEvent, publishDeactivationEvent, publishMonitoringEvent, publishOneEvent } from '../../../../src/events/one-events'
import { OneEventGenerated, OneEventType } from '../../../../src/contracts/events/one-event'

describe('One Adapter - Events', () => {
  const deploymentEvent: OneEventGenerated = {
    eventId: 'evt-deploy-001',
    eventType: OneEventType.DEPLOYMENT,
    executionReference: 'exec-001',
    userContext: { userId: 'USR-001' },
    onePayload: { target: 'resource' },
    state: 'processed',
  }

  const activationEvent: OneEventGenerated = {
    eventId: 'evt-activate-001',
    eventType: OneEventType.ACTIVATION,
    executionReference: 'exec-002',
    userContext: { userId: 'USR-002' },
    onePayload: { service: 'deployer' },
    state: 'pending',
  }

  const deactivationEvent: OneEventGenerated = {
    eventId: 'evt-deact-001',
    eventType: OneEventType.DEACTIVATION,
    executionReference: 'exec-003',
    userContext: { userId: 'USR-001' },
    onePayload: { reason: 'maintenance' },
    state: 'error',
  }

  const monitoringEvent: OneEventGenerated = {
    eventId: 'evt-mon-001',
    eventType: OneEventType.MONITORING,
    executionReference: 'exec-004',
    userContext: { userId: 'USR-002' },
    onePayload: { metric: 'cpu' },
    state: 'processed',
  }

  describe('publishDeploymentEvent', () => {
    it('debe crear una notification con el eventId correcto', () => {
      const notification = publishDeploymentEvent(deploymentEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-deploy-001')
      expect(notification.state).toBe('processed')
    })
  })

  describe('publishActivationEvent', () => {
    it('debe crear una notification con el eventId correcto', () => {
      const notification = publishActivationEvent(activationEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-activate-001')
      expect(notification.state).toBe('pending')
    })
  })

  describe('publishDeactivationEvent', () => {
    it('debe crear una notification con el eventId correcto', () => {
      const notification = publishDeactivationEvent(deactivationEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-deact-001')
      expect(notification.state).toBe('error')
    })
  })

  describe('publishMonitoringEvent', () => {
    it('debe crear una notification con el eventId correcto', () => {
      const notification = publishMonitoringEvent(monitoringEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-mon-001')
      expect(notification.state).toBe('processed')
    })
  })

  describe('publishOneEvent', () => {
    it('debe publicar un evento de despliegue y retornar notification', () => {
      const notification = publishOneEvent(deploymentEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-deploy-001')
    })

    it('debe publicar evento de activación', () => {
      const notification = publishOneEvent(activationEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-activate-001')
    })

    it('debe publicar evento de desactivación', () => {
      const notification = publishOneEvent(deactivationEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-deact-001')
    })

    it('debe publicar evento de monitoreo', () => {
      const notification = publishOneEvent(monitoringEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-mon-001')
    })
  })
})