/* One Adapter - Contract Tests
 * Tests para los contratos one.
 * Reutiliza types de runtime-contracts sin modificarlos.
 */

import { OneRequest, OneResponse, OneEventGenerated, OneEventType } from '../../../../src/contracts'

describe('One Adapter - Contracts', () => {
  describe('OneRequest', () => {
    it('debe crear una OneRequest con campos obligatorios', () => {
      const request: OneRequest = {
        oneReference: 'ONE-001',
        oneOperation: 'deployment',
        userContext: { userId: 'USR-001' },
        onePayload: { target: 'resource' },
      }
      expect(request.oneReference).toBe('ONE-001')
      expect(request.oneOperation).toBe('deployment')
    })

    it('debe permitir userContext opcional', () => {
      const request: OneRequest = {
        oneReference: 'ONE-002',
        oneOperation: 'activation',
      }
      expect(request.oneReference).toBe('ONE-002')
      expect(request.oneOperation).toBe('activation')
    })
  })

  describe('OneResponse', () => {
    it('debe crear una OneResponse con campos obligatorios', () => {
      const response: OneResponse = {
        oneReference: 'ONE-001',
        oneStatus: 'success',
        message: 'Test successful',
      }
      expect(response.oneReference).toBe('ONE-001')
      expect(response.oneStatus).toBe('success')
    })

    it('debe permitir oneData opcional', () => {
      const response: OneResponse = {
        oneReference: 'ONE-001',
        oneStatus: 'error',
        message: 'Error occurred',
        oneData: { code: 'E-01' },
      }
      expect(response.oneData).toBeDefined()
    })
  })

  describe('OneEventGenerated', () => {
    it('debe crear un OneEventGenerated con campos obligatorios', () => {
      const event: OneEventGenerated = {
        eventId: 'evt-001',
        eventType: OneEventType.DEPLOYMENT,
        executionReference: 'exec-001',
        userContext: { userId: 'USR-001' },
        onePayload: { target: 'resource' },
        state: 'processed',
      }
      expect(event.eventId).toBe('evt-001')
      expect(event.eventType).toBe(OneEventType.DEPLOYMENT)
    })

    it('debe aceptar otros tipos de evento', () => {
      const event: OneEventGenerated = {
        eventId: 'evt-002',
        eventType: OneEventType.ACTIVATION,
        executionReference: 'exec-002',
        userContext: {},
        onePayload: {},
        state: 'pending',
      }
      expect(event.eventType).toBe(OneEventType.ACTIVATION)
    })
  })
})