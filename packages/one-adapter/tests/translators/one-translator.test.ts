/* One Adapter - Translator Tests
 * Tests para los traductores Core <-> Consumer one.
 * Reutiliza tipos de runtime-contracts sin modificarlos.
 */

import { RuntimeRequest, RuntimeResponse } from 'runtime-contracts'
import { translateCoreToOneRequest, translateOneToCoreRequest, translateCoreToOneResponse, translateOneToCoreResponse } from '../../../../src/translators/one-translator'
import { OneRequest, OneResponse } from '../../../../src/contracts'

describe('One Adapter - Translators', () => {
  const coreRequest: RuntimeRequest = {
    request_id: 'REQ-001',
    consumer_id: 'one-1',
    consumer_type: 'one',
    identity_reference: 'id-123',
    capability_reference: 'cap-001',
    action: 'deployment',
    payload: { target: 'resource', quantity: 1 },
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
      tenant: 'one',
      workspace: 'one-workspace',
      organization: 'one-org',
      vertical: 'one',
      environment: 'production',
    },
    authorization: { decision: 'ALLOW', scopes: ['read'], roles: ['operator'] },
    capability: { capability_reference: 'cap-001', state: 'resolved', allowed: true },
    audit: undefined,
    notification: undefined,
    error: null,
  }

  describe('translateCoreToOneRequest', () => {
    it('de traducir un RuntimeRequest a OneRequest', () => {
      const oneRequest = translateCoreToOneRequest(coreRequest)
      expect(oneRequest).toBeDefined()
      expect(oneRequest.oneReference).toBe('REQ-001')
      expect(oneRequest.oneOperation).toBe('deployment')
    })

    it('de incluir consumerType en onePayload', () => {
      const oneRequest = translateCoreToOneRequest(coreRequest)
      expect(oneRequest.onePayload).toBeDefined()
      expect(oneRequest.onePayload?.consumerType).toBe('one')
    })
  })

  describe('translateOneToCoreRequest', () => {
    it('de traduce un OneRequest a RuntimeRequest', () => {
      const oneRequest: OneRequest = {
        oneReference: 'ONE-001',
        oneOperation: 'deployment',
        userContext: { userId: 'USR-001' },
        onePayload: { target: 'resource' },
      }
      const runtimeRequest = translateOneToCoreRequest(oneRequest)
      expect(runtimeRequest).toBeDefined()
      expect(runtimeRequest.id).toBe('ONE-001')
      expect(runtimeRequest.operation).toBe('deployment')
    })

    it('de preservar userContext en el payload', () => {
      const oneRequest: OneRequest = {
        oneReference: 'ONE-001',
        oneOperation: 'activation',
        userContext: { userId: 'USR-001' },
        onePayload: { service: 'deployer' },
      }
      const runtimeRequest = translateOneToCoreRequest(oneRequest)
      expect(runtimeRequest.context).toBeDefined()
    })
  })

  describe('translateCoreToOneResponse', () => {
    it('de traduce un RuntimeResponse a OneResponse', () => {
      const oneResponse = translateCoreToOneResponse(coreResponse)
      expect(oneResponse).toBeDefined()
      expect(oneResponse.oneReference).toBe('EXEC-001')
      expect(oneResponse.oneStatus).toBe('success')
    })

    it('de mapear success a oneStatus', () => {
      const negativeResponse: RuntimeResponse = {
        ...coreResponse,
        success: false,
        execution_state: 'failed',
        error: 'Service unavailable',
      }
      const oneResponse = translateCoreToOneResponse(negativeResponse)
      expect(oneResponse.oneStatus).toBe('error')
    })
  })

  describe('translateOneToCoreResponse', () => {
    it('de traduce un OneResponse a RuntimeResponse', () => {
      const oneResponse: OneResponse = {
        oneReference: 'EXEC-001',
        oneStatus: 'success',
        message: 'Operation successful',
        oneData: { decision: 'ALLOW' },
      }
      const runtimeResponse = translateOneToCoreResponse(oneResponse)
      expect(runtimeResponse).toBeDefined()
      expect(runtimeResponse.success).toBe(true)
      expect(runtimeResponse.execution_state).toBe('completed')
    })

    it('de incluir identity cuándo hay oneData', () => {
      const oneResponse: OneResponse = {
        oneReference: 'EXEC-001',
        oneStatus: 'success',
        oneData: {
          identity_reference: 'one-resource-ref',
          identity_state: 'active',
          verified: true,
        }
      }
      const runtimeResponse = translateOneToCoreResponse(oneResponse)
      expect(runtimeResponse.identity).toBeDefined()
      expect(runtimeResponse.identity?.identity_reference).toBe('one-resource-ref')
    })

    it('de incluir authorization cuándo hay oneData', () => {
      const oneResponse: OneResponse = {
        oneReference: 'EXEC-001',
        oneStatus: 'success',
        oneData: { decision: 'ALLOW', scopes: ['read'], roles: ['operator'] },
      }
      const runtimeResponse = translateOneToCoreResponse(oneResponse)
      expect(runtimeResponse.authorization).toBeDefined()
      expect(runtimeResponse.authorization?.decision).toBe('ALLOW')
    })
  })
}