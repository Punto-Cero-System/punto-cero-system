/* System AI Adapter - Core Client Tests
 * Tests para el Core Client system AI.
 * Reutiliza la implementación CoreClient sin modificar packages/core-client.
 */

import { SystemAIClient } from '../../../../src/core-client'

describe('System AI Adapter - Core Client', () => {
  let client: any

  beforeEach(() => {
    client = new (await import('../../../../src/core-client')).SystemAIClient('system-ai-client-test')
  })

  describe('SystemAIClient initialization', () => {
    it('debe inicializar con estado disconnected', () => {
      expect(client.getStatus()).toBe('disconnected')
    })

    it('de tener clientId configurado', () => {
      expect(client.clientId).toBe('system-ai-client-test')
    })

    it('de tener version por defecto', () => {
      expect(client.version).toBe('0.2.0-next')
    })
  })

  describe('SystemAIClient configure', () => {
    it('debe cambiar a connected después de initialize', async () => {
      const config = {
        endpoint: 'http://core.local:3000',
        coreVersion: '1.0.0',
        timeout: 30000,
        modelId: 'MDL-001',
        modelType: 'training',
      }
      await client.initialize(config)
      expect(client.getStatus()).toBe('connected')
    })

    it('de actualizar config después de initialize', async () => {
      const config = {
        endpoint: 'http://core.local:3000',
        coreVersion: '1.0.0',
        timeout: 30000,
      }
      await client.initialize(config)
      expect(client.config).toEqual(expect.objectContaining(config))
    })
  })

  describe('SystemAIClient status management', () => {
    it('debe permitir setStatus y getStatus', () => {
      client.setStatus('connected' as any)
      expect(client.getStatus()).toBe('connected')
    })

    it('de mantener estados válidos', () => {
      expect(['disconnected', 'connecting', 'connected', 'disconnecting']).toContain(client.getStatus())
    })
  })
})