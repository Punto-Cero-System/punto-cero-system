/* System AI Adapter - Events Tests
 * Tests para el publisher de eventos system AI.
 * Reutiliza la estructura RuntimeNotification pero con semantics system AI.
 */

import { RuntimeNotification } from 'runtime-contracts'
import { publishTrainingEvent, publishInferenceEvent, publishModelUpdateEvent, publishMonitoringEvent, publishSystemAIEvent } from '../../../../src/events/system-ai-events'
import { SystemAIEventGenerated, SystemAIEventType } from '../../../../src/contracts/events/system-ai-event'

describe('System AI Adapter - Events', () => {
  const trainingEvent: SystemAIEventGenerated = {
    eventId: 'evt-train-001',
    eventType: SystemAIEventType.TRAINING,
    executionReference: 'exec-001',
    modelContext: { modelId: 'MDL-001' },
    aiPayload: { data: 'sample' },
    state: 'processed',
  }

  const inferenceEvent: SystemAIEventGenerated = {
    eventId: 'evt-infer-001',
    eventType: SystemAIEventType.INFERENCE,
    executionReference: 'exec-002',
    modelContext: { modelId: 'MDL-001' },
    aiPayload: { data: 'input' },
    state: 'pending',
  }

  const modelUpdateEvent: SystemAIEventGenerated = {
    eventId: 'evt-update-001',
    eventType: SystemAIEventType.MODEL_UPDATE,
    executionReference: 'exec-003',
    modelContext: { modelId: 'MDL-001' },
    aiPayload: { update: 'weights' },
    state: 'error',
  }

  const monitoringEvent: SystemAIEventGenerated = {
    eventId: 'evt-mon-001',
    eventType: SystemAIEventType.MONITORING,
    executionReference: 'exec-004',
    modelContext: { modelId: 'MDL-001' },
    aiPayload: { metric: 'loss' },
    state: 'acknowledged',
  }

  describe('publishTrainingEvent', () => {
    it('debe crear una notification con el eventId correcto', () => {
      const notification = publishTrainingEvent(trainingEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-train-001')
      expect(notification.state).toBe('processed')
    })
  })

  describe('publishInferenceEvent', () => {
    it('debe crear una notification con el eventId correcto', () => {
      const notification = publishInferenceEvent(inferenceEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-infer-001')
      expect(notification.state).toBe('pending')
    })
  })

  describe('publishModelUpdateEvent', () => {
    it('debe crear una notification con el eventId correcto', () => {
      const notification = publishModelUpdateEvent(modelUpdateEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-update-001')
      expect(notification.state).toBe('error')
    })
  })

  describe('publishMonitoringEvent', () => {
    it('debe crear una notification con el eventId correcto', () => {
      const notification = publishMonitoringEvent(monitoringEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-mon-001')
      expect(notification.state).toBe('acknowledged')
    })
  })

  describe('publishSystemAIEvent', () => {
    it('debe publicar un evento de entrenamiento y retornar notification', () => {
      const notification = publishSystemAIEvent(trainingEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-train-001')
    })

    it('de publicar evento de inferencia', () => {
      const notification = publishSystemAIEvent(inferenceEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-infer-001')
    })

    it('de publicar evento de actualización de modelo', () => {
      const notification = publishSystemAIEvent(modelUpdateEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-update-001')
    })

    it('de publicar evento de monitoreo', () => {
      const notification = publishSystemAIEvent(monitoringEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-mon-001')
    })
  })
}