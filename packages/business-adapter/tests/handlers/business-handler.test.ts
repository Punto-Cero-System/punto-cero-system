/* Business Adapter - Handler Tests
 * Tests para los handlers del dominio business.
 * Probar integración con Core Client y translators.
 */

import { BusinessCoreClient } from '../../../../src/core-client'
import { BusinessOrderHandler, BusinessTransactionHandler, BusinessFulfillmentHandler, BusinessNotificationHandler } from '../../../../src/handlers/business-handler'
import { BusinessRequest, BusinessResponse } from '../../../../src/contracts'

describe('Business Adapter - Handlers', () => {
  let client: BusinessCoreClient
  let orderHandler: BusinessOrderHandler
  let transactionHandler: BusinessTransactionHandler
  let fulfillmentHandler: BusinessFulfillmentHandler
  let notificationHandler: BusinessNotificationHandler

  beforeEach(() => {
    client = new BusinessCoreClient('business-handler-test')
    orderHandler = new BusinessOrderHandler(client)
    transactionHandler = new BusinessTransactionHandler(client)
    fulfillmentHandler = new BusinessFulfillmentHandler(client)
    notificationHandler = new BusinessNotificationHandler(client)
  })

  describe('BusinessOrderHandler', () => {
    it('debe fallar si el cliente no está conectado', async () => {
      const request: BusinessRequest = {
        businessReference: 'TEST-001',
        businessOperation: 'order',
        organizationalContext: {},
        operationalPayload: {},
      }
      await expect(orderHandler.handleOrderRequest(request))
        .rejects.toThrow('Core client no está conectado')
    })

    it('debe procesar pedido exitosamente cuando está conectado', async () => {
      ;(client as any).setStatus('connected')
      const request: BusinessRequest = {
        businessReference: 'TEST-001',
        businessOperation: 'order',
        organizationalContext: { orgId: 'ORG-001' },
        operationalPayload: { item: 'widget' },
      }
      const response = await orderHandler.handleOrderRequest(request)
      expect(response.businessStatus).toBe('success')
      expect(response.businessReference).toBe('TEST-001')
    })
  })

  describe('BusinessTransactionHandler', () => {
    it('debe fallar si el cliente no está conectado', async () => {
      const request: BusinessRequest = {
        businessReference: 'TEST-002',
        businessOperation: 'transaction',
        organizationalContext: {},
        operationalPayload: {},
      }
      await expect(transactionHandler.handleTransactionRequest(request))
        .rejects.toThrow('Core client no está conectado')
    })

    it('debe procesar transacción exitosamente cuando está conectado', async () => {
      ;(client as any).setStatus('connected')
      const request: BusinessRequest = {
        businessReference: 'TEST-002',
        businessOperation: 'transaction',
        organizationalContext: { orgId: 'ORG-001' },
        operationalPayload: { amount: 50 },
      }
      const response = await transactionHandler.handleTransactionRequest(request)
      expect(response.businessStatus).toBe('success')
      expect(response.businessReference).toBe('TEST-002')
    })
  })

  describe('BusinessFulfillmentHandler', () => {
    it('debe fallar si el cliente no está conectado', async () => {
      const request: BusinessRequest = {
        businessReference: 'TEST-003',
        businessOperation: 'fulfillment',
        organizationalContext: {},
        operationalPayload: {},
      }
      await expect(fulfillmentHandler.handleFulfillmentRequest(request))
        .rejects.toThrow('Core client no está conectado')
    })

    it('debe procesar cumplimiento exitosamente cuando está conectado', async () => {
      ;(client as any).setStatus('connected')
      const request: BusinessRequest = {
        businessReference: 'TEST-003',
        businessOperation: 'fulfillment',
        organizationalContext: { orgId: 'ORG-001' },
        operationalPayload: { status: 'shipped' },
      }
      const response = await fulfillmentHandler.handleFulfillmentRequest(request)
      expect(response.businessStatus).toBe('success')
      expect(response.businessReference).toBe('TEST-003')
    })
  })

  describe('BusinessNotificationHandler', () => {
    it('debe fallar si el cliente no está conectado', async () => {
      const request: BusinessRequest = {
        businessReference: 'TEST-004',
        businessOperation: 'notification',
        organizationalContext: {},
        operationalPayload: {},
      }
      await expect(notificationHandler.handleNotificationRequest(request))
        .rejects.toThrow('Core client no está conectado')
    })

    it('debe procesar notificación exitosamente cuando está conectado', async () => {
      ;(client as any).setStatus('connected')
      const request: BusinessRequest = {
        businessReference: 'TEST-004',
        businessOperation: 'notification',
        organizationalContext: { orgId: 'ORG-001' },
        operationalPayload: { message: 'Test' },
      }
      const response = await notificationHandler.handleNotificationRequest(request)
      expect(response.businessStatus).toBe('success')
      expect(response.businessReference).toBe('TEST-004')
    })
  })
})