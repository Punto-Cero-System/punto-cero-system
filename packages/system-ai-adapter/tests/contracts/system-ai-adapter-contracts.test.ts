/* System AI Adapter - Contract Tests
 * Tests para los contratos system AI.
 * Reutiliza types de runtime-contracts sin modificarlos.
 */

import { SystemAIRequest, SystemAIResponse, SystemAIEventGenerated, SystemAIEventType } from '../../../../src/contracts'

describe('System AI Adapter - Contracts', () => {
  describe('SystemAIRequest', () => {
    it('debe crear un SystemAIRequest con campos obligatorios', () => {
      const request: SystemAIRequest = {
        aiReference: 'AI-001',
        aiOperation: 'training',
        modelContext: { modelId: 'MDL-001' },
        aiPayload: { data: 'sample' },
      }
      expect(request.aiReference).toBe('AI-001')
      expect(request.aiOperation).toBe('training')
    })

    it('de permitir modelContext opcional', () => {
      const request: SystemAIRequest = {
        aiReference: 'AI-002',
        aiOperation: 'inference',
      }
      expect(request.aiReference).toBe('AI-002')
      expect(request.aiOperation).toBe('inference')
    })
  })

  describe('SystemAIResponse', () => {
    it('debe crear un SystemAIResponse con campos obligatorios', () => {
      const response: SystemAIResponse = {
        aiReference: 'AI-001',
        aiStatus: 'success',
        message: 'Test successful',
      }
      expect(response.aiReference).toBe('AI-001')
      expect(response.aiStatus).toBe('success')
    })

    it('de permitir aiData opcional', () => {
      const response: SystemAIResponse = {
        aiReference: 'AI-001',
        aiStatus: 'training',
        message: 'Training in progress',
        aiData: { modelVersion: 'v1.0' },
      }
      expect(response.aiData).toBeDefined()
    })
  })

  describe('SystemAIEventGenerated', () => {
    it('de crear un SystemAIEventGenerated con campos obligatorios', () => {
      const event: SystemAIEventGenerated = {
        eventId: 'evt-001',
        eventType: SystemAIEventType.TRAINING,
        executionReference: 'exec-001',
        modelContext: { modelId: 'MDL-001' },
        aiPayload: { data: 'sample' },
        state: 'processed',
      }
      expect(event.eventId).toBe('evt-001')
      expect(event.eventType).toBe(SystemAIEventType.TRAINING)
    })

    it('de aceptar otros tipos de evento', () => {
      const event: SystemAIEventGenerated = {
        eventId: 'evt-002',
        eventType: SystemAIEventType.INFERENCE,
        executionReference: 'exec-002',
        modelContext: {},
        aiPayload: {},
        state: 'pending',
      }
      expect(event.eventType).toBe(SystemAIEventType.INFERENCE)
    })
  })
})