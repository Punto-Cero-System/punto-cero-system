/* System AI Adapter - Handler Tests
 * Handlers propios del dominio system AI.
 * Reutiliza la infraestructura Core pero implementa lógica específica de system AI.
 */

import { SystemAIClient } from '../../../../src/core-client'
import { SystemAITrainingHandler, SystemAIInferenceHandler, SystemAIModelUpdateHandler, SystemAIMonitoringHandler } from '../../../../src/handlers/system-ai-handler'

describe('System AI Adapter - Handlers', () => {
  let client: SystemAIClient
  let trainingHandler: SystemAITrainingHandler
  let inferenceHandler: SystemAIInferenceHandler
  let modelUpdateHandler: SystemAIModelUpdateHandler
  let monitoringHandler: SystemAIMonitoringHandler

  beforeEach(() => {
    client = new SystemAIClient('system-ai-handler-test')
    trainingHandler = new SystemAITrainingHandler(client)
    inferenceHandler = new SystemAIInferenceHandler(client)
    modelUpdateHandler = new SystemAIModelUpdateHandler(client)
    monitoringHandler = new SystemAIMonitoringHandler(client)
  })

  describe('SystemAITrainingHandler', () => {
    it('debe fallar si el cliente no está conectado', async () => {
      const request: any = {
        aiReference: 'AI-TEST-001',
        aiOperation: 'training',
        modelContext: {},
        aiPayload: {},
      }
      await expect(trainingHandler.handleTrainingRequest(request))
        .rejects.toThrow('Core client no está conectado')
    })

    it('procesar entrenamiento exitosamente cuando está conectado', async () => {
      ;(client as any).setStatus('connected')
      const request: any = {
        aiReference: 'AI-TEST-001',
        aiOperation: 'training',
        modelContext: { modelId: 'MDL-001' },
        aiPayload: { data: 'sample' },
      }
      const response = await trainingHandler.handleTrainingRequest(request)
      expect(response.aiStatus).toBe('training')
      expect(response.aiReference).toBe('AI-TEST-001')
    })
  })

  describe('SystemAIInferenceHandler', () => {
    it('debe fallar si el cliente no está conectado', async () => {
      const request: any = {
        aiReference: 'AI-TEST-002',
        aiOperation: 'inference',
        modelContext: {},
        aiPayload: {},
      }
      await expect(inferenceHandler.handleInferenceRequest(request))
        .rejects.toThrow('Core client no está conectado')
    })

    it('procesar inferencia exitosamente cuando está conectado', async () => {
      ;(client as any).setStatus('connected')
      const request: any = {
        aiReference: 'AI-TEST-002',
        aiOperation: 'inference',
        modelContext: { modelId: 'MDL-001' },
        aiPayload: { data: 'input' },
      }
      const response = await inferenceHandler.handleInferenceRequest(request)
      expect(response.aiStatus).toBe('inference')
      expect(response.aiReference).toBe('AI-TEST-002')
    })
  })

  describe('SystemAIModelUpdateHandler', () => {
    it('debe fallar si el cliente no está conectado', async () => {
      const request: any = {
        aiReference: 'AI-TEST-003',
        aiOperation: 'model_update',
        modelContext: {},
        aiPayload: {},
      }
      await expect(modelUpdateHandler.handleModelUpdateRequest(request))
        .rejects.toThrow('Core client no está conectado')
    })

    it('procesar actualización de modelo exitosamente cuando está conectado', async () => {
      ;(client as any).setStatus('connected')
      const request: any = {
        aiReference: 'AI-TEST-003',
        aiOperation: 'model_update',
        modelContext: { modelId: 'MDL-001' },
        aiPayload: { update: 'weights' },
      }
      const response = await modelUpdateHandler.handleModelUpdateRequest(request)
      expect(response.aiStatus).toBe('model_update')
      expect(response.aiReference).toBe('AI-TEST-003')
    })
  })

  describe('SystemAIMonitoringHandler', () => {
    it('debe fallar si el cliente no está conectado', async () => {
      const request: any = {
        aiReference: 'AI-TEST-004',
        aiOperation: 'monitoring',
        modelContext: {},
        aiPayload: {},
      }
      await expect(monitoringHandler.handleMonitoringRequest(request))
        .rejects.toThrow('Core client no está conectado')
    })

    it('procesar monitoreo exitosamente cuando está conectado', async () => {
      ;(client as any).setStatus('connected')
      const request: any = {
        aiReference: 'AI-TEST-004',
        aiOperation: 'monitoring',
        modelContext: { modelId: 'MDL-001' },
        aiPayload: { metric: 'loss' },
      }
      const response = await monitoringHandler.handleMonitoringRequest(request)
      expect(response.aiStatus).toBe('monitoring')
      expect(response.aiReference).toBe('AI-TEST-004')
    })
  })
})