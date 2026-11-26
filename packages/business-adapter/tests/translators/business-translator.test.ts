/* Business Adapter - Translator Tests
 * Tests para los traductores Core <-> Consumer business.
 * Reutiliza tipos de runtime-contracts sin modificarlos.
 */

import { RuntimeRequest, RuntimeResponse } from 'runtime-contracts'
import { translateCoreToBusinessRequest, translateBusinessToCoreRequest, translateCoreToBusinessResponse, translateBusinessToCoreResponse } from '../../../../src/translators/business-translator'
import { BusinessRequest, BusinessResponse } from '../../../../src/contracts'

describe('Business Adapter - Translators', () => {
  const coreRequest: RuntimeRequest = {
    request_id: 'REQ-001',
    consumer_id: 'business-1',
    consumer_type: 'business',
    identity_reference: 'id-123',
    capability_reference: 'cap-001',
    action: 'order',
    payload: { item: 'widget', quantity: 1 },
    timestamp: new Date().toISOString(),
  }

  const coreResponse: RuntimeResponse = {
    execution_id: 'EXEC-001',
    success: true,
    execution_state: 'completed',
    identity: {
      identity_reference: 'id-123',
      identity_state: 'active',
      verified: true,
    },
    context: {
      tenant: 'business',
      workspace: 'business-workspace',
      organization: 'biz-org',
      vertical: 'business',
      environment: 'production',
    },
    authorization: { decision: 'ALLOW', scopes: ['read'], roles: ['sales'] },
    capability: { capability_reference: 'cap-001', state: 'resolved', allowed: true },
    audit: undefined,
    notification: undefined,
    error: null,
  }

  describe('translateCoreToBusinessRequest', () => {
    it('debe traducir un RuntimeRequest a BusinessRequest', () => {
      const businessRequest = translateCoreToBusinessRequest(coreRequest)
      expect(businessRequest).toBeDefined()
      expect(businessRequest.businessReference).toBe('REQ-001')
      expect(businessRequest.businessOperation).toBe('order')
    })

    it('debe incluir consumerType en operationalPayload', () => {
      const businessRequest = translateCoreToBusinessRequest(coreRequest)
      expect(businessRequest.operationalPayload).toBeDefined()
      expect(businessRequest.operationalPayload?.consumerType).toBe('business')
    })
  })

  describe('translateBusinessToCoreRequest', () => {
    it('debe traducir un BusinessRequest a RuntimeRequest', () => {
      const businessRequest: BusinessRequest = {
        businessReference: 'BIZ-001',
        businessOperation: 'order',
        organizationalContext: { orgId: 'ORG-001' },
        operationalPayload: { item: 'widget' },
      }
      const runtimeRequest = translateBusinessToCoreRequest(businessRequest)
      expect(runtimeRequest).toBeDefined()
      expect(runtimeRequest.id).toBe('BIZ-001')
      expect(runtimeRequest.operation).toBe('order')
    })

    it('debe preservar organizationalContext en el payload', () => {
      const businessRequest: BusinessRequest = {
        businessReference: 'BIZ-001',
        businessOperation: 'treatment',
        organizationalContext: { orgId: 'ORG-001' },
        operationalPayload: { treatmentCode: 'T01' },
      }
      const runtimeRequest = translateBusinessToCoreRequest(businessRequest)
      expect(runtimeRequest.context).toBeDefined()
    })
  })

  describe('translateCoreToBusinessResponse', () => {
    it('debe traducir un RuntimeResponse a BusinessResponse', () => {
      const businessResponse = translateCoreToBusinessResponse(coreResponse)
      expect(businessResponse).toBeDefined()
      expect(businessResponse.businessReference).toBe('EXEC-001')
      expect(businessResponse.businessStatus).toBe('success')
    })

    it('debe mapear success a businessStatus', () => {
      const negativeResponse: RuntimeResponse = {
        ...coreResponse,
        success: false,
        execution_state: 'failed',
        error: 'Service unavailable',
      }
      const businessResponse = translateCoreToBusinessResponse(negativeResponse)
      expect(businessResponse.businessStatus).toBe('error')
    })
  })

  describe('translateBusinessToCoreResponse', () => {
    it('debe traducir un BusinessResponse a RuntimeResponse', () => {
      const businessResponse: BusinessResponse = {
        businessReference: 'EXEC-001',
        businessStatus: 'success',
        message: 'Operation successful',
        operationalData: { decision: 'ALLOW' },
      }
      const runtimeResponse = translateBusinessToCoreResponse(businessResponse)
      expect(runtimeResponse).toBeDefined()
      expect(runtimeResponse.success).toBe(true)
      expect(runtimeResponse.execution_state).toBe('completed')
    })

    it('debe incluir identity cuándo hay operationalData', () => {
      const businessResponse: BusinessResponse = {
        businessReference: 'EXEC-001',
        businessStatus: 'success',
        operationalData: {
          identity_reference: 'biz-org-ref',
          identity_state: 'active',
          verified: true,
        },
      }
      const runtimeResponse = translateBusinessToCoreResponse(businessResponse)
      expect(runtimeResponse.identity).toBeDefined()
      expect(runtimeResponse.identity?.identity_reference).toBe('biz-org-ref')
    })

    it('debe incluir authorization cuándo hay operationalData', () => {
      const businessResponse: BusinessResponse = {
        businessReference: 'EXEC-001',
        businessStatus: 'success',
        operationalData: { decision: 'ALLOW', scopes: ['read'], roles: ['sales'] },
      }
      const runtimeResponse = translateBusinessToCoreResponse(businessResponse)
      expect(runtimeResponse.authorization).toBeDefined()
      expect(runtimeResponse.authorization?.decision).toBe('ALLOW')
    })
  })
})