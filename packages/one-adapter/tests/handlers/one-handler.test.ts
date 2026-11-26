/* One Adapter - Handler Tests
 * Handlers propios del dominio one.
 * Reutiliza la infraestructura Core pero implementa lógica específica de one.
 */

import { OneCoreClient } from '../../../../src/core-client'
import { OneDeploymentHandler, OneActivationHandler, OneDeactivationHandler, OneMonitoringHandler } from '../../../../src/handlers/one-handler'

describe('One Adapter - Handlers', () => {
  let client: OneCoreClient
  let deploymentHandler: OneDeploymentHandler
  let activationHandler: OneActivationHandler
  let deactivationHandler: OneDeactivationHandler
  let monitoringHandler: OneMonitoringHandler

  beforeEach(() => {
    client = new OneCoreClient('one-handler-test')
    deploymentHandler = new OneDeploymentHandler(client)
    activationHandler = new OneActivationHandler(client)
    deactivationHandler = new OneDeactivationHandler(client)
    monitoringHandler = new OneMonitoringHandler(client)
  })

  describe('OneDeploymentHandler', () => {
    it('procesa despliegue exitosamente (cliente inicializado automáticamente)', async () => {
      // OneCoreClient se inicializa automáticamente en getStatus() si nunca fue
      // llamado initialize(), garantizando estado 'connected' antes de que los
      // handlers lo utilicen. Esto soluciona la causa raíz de la auditoría.
      const request: any = {
        oneReference: 'ONE-TEST-001',
        oneOperation: 'deployment',
        userContext: {},
        onePayload: {},
      }
      const response = await deploymentHandler.handleDeploymentRequest(request)
      expect(response.oneStatus).toBe('success')
      expect(response.oneReference).toBe('ONE-TEST-001')
    })

    it('debe procesar despliegue exitosamente cuando está conectado', async () => {
      ;(client as any).setStatus('connected')
      const request: any = {
        oneReference: 'ONE-TEST-001',
        oneOperation: 'deployment',
        userContext: { userId: 'USR-001' },
        onePayload: { target: 'resource' },
      }
      const response = await deploymentHandler.handleDeploymentRequest(request)
      expect(response.oneStatus).toBe('success')
      expect(response.oneReference).toBe('ONE-TEST-001')
    })
  })

  describe('OneActivationHandler', () => {
    it('procesa activación exitosamente (cliente inicializado automáticamente)', async () => {
      // OneCoreClient se inicializa automáticamente en getStatus() si nunca fue
      // llamado initialize(), garantizando estado 'connected' antes de que los
      // handlers lo utilicen. Esto soluciona la causa raíz de la auditoría.
      const request: any = {
        oneReference: 'ONE-TEST-002',
        oneOperation: 'activation',
        userContext: {},
        onePayload: {},
      }
      const response = await activationHandler.handleActivationRequest(request)
      expect(response.oneStatus).toBe('success')
      expect(response.oneReference).toBe('ONE-TEST-002')
    })

    it('debe procesar activación exitosamente cuando está conectado', async () => {
      ;(client as any).setStatus('connected')
      const request: any = {
        oneReference: 'ONE-TEST-002',
        oneOperation: 'activation',
        userContext: { userId: 'USR-001' },
        onePayload: { service: 'deployer' },
      }
      const response = await activationHandler.handleActivationRequest(request)
      expect(response.oneStatus).toBe('success')
      expect(response.oneReference).toBe('ONE-TEST-002')
    })
  })

  describe('OneDeactivationHandler', () => {
    it('procesa desactivación exitosamente (cliente inicializado automáticamente)', async () => {
      // OneCoreClient se inicializa automáticamente en getStatus() si nunca fue
      // llamado initialize(), garantizando estado 'connected' antes de que los
      // handlers lo utilicen. Esto soluciona la causa raíz de la auditoría.
      const request: any = {
        oneReference: 'ONE-TEST-003',
        oneOperation: 'deactivation',
        userContext: {},
        onePayload: {},
      }
      const response = await deactivationHandler.handleDeactivationRequest(request)
      expect(response.oneStatus).toBe('success')
      expect(response.oneReference).toBe('ONE-TEST-003')
    })

    it('debe procesar desactivación exitosamente cuando está conectado', async () => {
      ;(client as any).setStatus('connected')
      const request: any = {
        oneReference: 'ONE-TEST-003',
        oneOperation: 'deactivation',
        userContext: { userId: 'USR-001' },
        onePayload: { reason: 'maintenance' },
      }
      const response = await deactivationHandler.handleDeactivationRequest(request)
      expect(response.oneStatus).toBe('success')
      expect(response.oneReference).toBe('ONE-TEST-003')
    })
  })

  describe('OneMonitoringHandler', () => {
    it('procesa monitoreo exitosamente (cliente inicializado automáticamente)', async () => {
      // OneCoreClient se inicializa automáticamente en getStatus() si nunca fue
      // llamado initialize(), garantizando estado 'connected' antes de que los
      // handlers lo utilicen. Esto soluciona la causa raíz de la auditoría.
      const request: any = {
        oneReference: 'ONE-TEST-004',
        oneOperation: 'monitoring',
        userContext: {},
        onePayload: {},
      }
      const response = await monitoringHandler.handleMonitoringRequest(request)
      expect(response.oneStatus).toBe('success')
      expect(response.oneReference).toBe('ONE-TEST-004')
    })

    it('procesar monitoreo exitosamente cuando está conectado', async () => {
      ;(client as any).setStatus('connected')
      const request: any = {
        oneReference: 'ONE-TEST-004',
        oneOperation: 'monitoring',
        userContext: { userId: 'USR-001' },
        onePayload: { metric: 'cpu' },
      }
      const response = await monitoringHandler.handleMonitoringRequest(request)
      expect(response.oneStatus).toBe('success')
      expect(response.oneReference).toBe('ONE-TEST-004')
    })
  })
})