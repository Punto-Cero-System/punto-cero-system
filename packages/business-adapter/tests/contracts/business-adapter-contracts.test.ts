/* Business Adapter - Contract Tests
 * Tests para los contratos business.
 * Reutiliza types de runtime-contracts sin modificarlos.
 */

import { BusinessRequest, BusinessResponse, BusinessEventGenerated, BusinessEventType } from '../../../../src/contracts'

describe('Business Adapter - Contracts', () => {
  describe('BusinessRequest', () => {
    it('debe crear una BusinessRequest con campos obligatorios', () => {
      const request: BusinessRequest = {
        businessReference: 'BIZ-001',
        businessOperation: 'order',
        organizationalContext: { orgId: 'ORG-001' },
        operationalPayload: { item: 'widget' },
      }
      expect(request.businessReference).toBe('BIZ-001')
      expect(request.businessOperation).toBe('order')
    })

    it('debe permitir organizationalContext opcional', () => {
      const request: BusinessRequest = {
        businessReference: 'BIZ-002',
        businessOperation: 'transaction',
      }
      expect(request.businessReference).toBe('BIZ-002')
      expect(request.businessOperation).toBe('transaction')
    })
  })

  describe('BusinessResponse', () => {
    it('debe crear una BusinessResponse con campos obligatorios', () => {
      const response: BusinessResponse = {
        businessReference: 'BIZ-001',
        businessStatus: 'success',
        message: 'Test successful',
      }
      expect(response.businessReference).toBe('BIZ-001')
      expect(response.businessStatus).toBe('success')
    })

    it('debe permitir operationalData opcional', () => {
      const response: BusinessResponse = {
        businessReference: 'BIZ-001',
        businessStatus: 'error',
        message: 'Error occurred',
        operationalData: { code: 'E-01' },
      }
      expect(response.operationalData).toBeDefined()
    })
  })

  describe('BusinessEventGenerated', () => {
    it('debe crear un BusinessEventGenerated con campos obligatorios', () => {
      const event: BusinessEventGenerated = {
        eventId: 'evt-001',
        eventType: BusinessEventType.ORDER,
        executionReference: 'exec-001',
        organizationalContext: { orgId: 'ORG-001' },
        operationalPayload: { orderId: 'ORD-001' },
        state: 'processed',
      }
      expect(event.eventId).toBe('evt-001')
      expect(event.eventType).toBe(BusinessEventType.ORDER)
    })

    it('debe aceptar otros tipos de evento', () => {
      const event: BusinessEventGenerated = {
        eventId: 'evt-002',
        eventType: BusinessEventType.TRANSACTION,
        executionReference: 'exec-002',
        organizationalContext: {},
        operationalPayload: {},
        state: 'pending',
      }
      expect(event.eventType).toBe(BusinessEventType.TRANSACTION)
    })
  })
})