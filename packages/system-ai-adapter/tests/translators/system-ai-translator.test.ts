/* System AI Adapter - Translator Tests
 * Tests para los traductores Core <-> Consumer system AI.
 * Reutiliza tipos de runtime-contracts sin modificarlos.
 */

import { RuntimeRequest, RuntimeResponse } from 'runtime-contracts'
import { translateCoreToSystemAIRequest, translateSystemAIToCoreRequest, translateCoreToSystemAIResponse, translateSystemAIToCoreResponse } from '../../../../src/translators/system-ai-translator'
import { SystemAIRequest, SystemAIResponse } from '../../../../src/contracts'

describe('System AI Adapter - Translators', () => {
  const coreRequest: RuntimeRequest = {
    request_id: 'REQ-001',
    consumer_id: 'system-ai-1',
    consumer_type: 'system-ai',
    identity_reference: 'id-123',
    capability_reference: 'cap-001',
    action: 'training',
    payload: { data: 'sample', epochs: 10 },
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
      tenant: 'system-ai',
      workspace: 'system-ai-workspace',
      organization: 'ai-org',
      vertical: 'system-ai',
      environment: 'production',
    },
    authorization: { decision: 'ALLOW', scopes: ['read'], roles: ['trainer'] },
    capability: { capability_reference: 'cap-001', state: 'resolved', allowed: true },
    audit: undefined,
    notification: undefined,
    error: null,
  }

  describe('translateCoreToSystemAIRequest', () => {
    it('de traducir un RuntimeRequest a SystemAIRequest', () => {
      const systemAIRequest = translateCoreToSystemAIRequest(coreRequest)
      expect(systemAIRequest).toBeDefined()
      expect(systemAIRequest.aiReference).toBe('REQ-001')
      expect(systemAIRequest.aiOperation).toBe('training')
    })

    it('de incluir modelContext en aiPayload', () => {
      const systemAIRequest = translateCoreToSystemAIRequest(coreRequest)
      expect(systemAIRequest.aiPayload).toBeDefined()
      expect(systemAIRequest.aiPayload?.modelContext).toBeDefined()
    })
  })

  describe('translateSystemAIToCoreRequest', () => {
    it('de traducir un SystemAIRequest a RuntimeRequest', () => {
      const systemAIRequest: SystemAIRequest = {
        aiReference: 'AI-001',
        aiOperation: 'training',
        modelContext: { modelId: 'MDL-001' },
        aiPayload: { data: 'sample' },
      }
      const runtimeRequest = translateSystemAIToCoreRequest(systemAIRequest)
      expect(runtimeRequest).toBeDefined()
      expect(runtimeRequest.id).toBe('AI-001')
      expect(runtimeRequest.operation).toBe('training')
    })

    it('de preservar modelContext en el payload', () => {
      const systemAIRequest: SystemAIRequest = {
        aiReference: 'AI-001',
        aiOperation: 'inference',
        modelContext: { modelId: 'MDL-001' },
        aiPayload: { data: 'input' },
      }
      const runtimeRequest = translateSystemAIToCoreRequest(systemAIRequest)
      expect(runtimeRequest.context).toBeDefined()
    })
  })

  describe('translateCoreToSystemAIResponse', () => {
    it('de traducir un RuntimeResponse a SystemAIResponse', () => {
      const systemAIResponse = translateCoreToSystemAIResponse(coreResponse)
      expect(systemAIResponse).toBeDefined()
      expect(systemAIResponse.aiReference).toBe('EXEC-001')
      expect(systemAIResponse.aiStatus).toBe('success')
    })

    it('de mapear success a aiStatus', () => {
      const negativeResponse: RuntimeResponse = {
        ...coreResponse,
        success: false,
        execution_state: 'failed',
        error: 'Service unavailable',
      }
      const systemAIResponse = translateCoreToSystemAIResponse(negativeResponse)
      expect(systemAIResponse.aiStatus).toBe('error')
    })
  })

  describe('translateSystemAIToCoreResponse', () => {
    it('de traducir un SystemAIResponse a RuntimeResponse', () => {
      const systemAIResponse: SystemAIResponse = {
        aiReference: 'EXEC-001',
        aiStatus: 'success',
        message: 'Operation successful',
        aiData: { decision: 'ALLOW' },
      }
      const runtimeResponse = translateSystemAIToCoreResponse(systemAIResponse)
      expect(runtimeResponse).toBeDefined()
      expect(runtimeResponse.success).toBe(true)
      expect(runtimeResponse.execution_state).toBe('completed')
    })

    it('de incluir identity cuándo hay aiData', () => {
      const systemAIResponse: SystemAIResponse = {
        aiReference: 'EXEC-001',
        aiStatus: 'success',
        aiData: {
          identity_reference: 'ai-model-ref',
          identity_state: 'active',
          verified: true,
        }
      }
      const runtimeResponse = translateSystemAIToCoreResponse(systemAIResponse)
      expect(runtimeResponse.identity).toBeDefined()
      expect(runtimeResponse.identity?.identity_reference).toBe('ai-model-ref')
    })

    it('de incluir authorization cuándo hay aiData', () => {
      const systemAIResponse: SystemAIResponse = {
        aiReference: 'EXEC-001',
        aiStatus: 'success',
        aiData: { decision: 'ALLOW', scopes: ['read'], roles: ['trainer'] },
      }
      const runtimeResponse = translateSystemAIToCoreResponse(systemAIResponse)
      expect(runtimeResponse.authorization).toBeDefined()
      expect(runtimeResponse.authorization?.decision).toBe('ALLOW')
    })
  })
})