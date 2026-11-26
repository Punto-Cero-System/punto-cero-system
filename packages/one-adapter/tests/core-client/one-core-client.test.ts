/* One Adapter - Core Client Tests
 * Tests para el Core Client one.
 * Reutiliza la implementación CoreClient sin modificar packages/core-client.
 */

import { OneCoreClient } from '../../../../src/core-client'

describe('One Adapter - Core Client', () => {
  let client: any

  beforeEach(() => {
    client = new (await import('../../../../src/core-client')).OneCoreClient('one-client-test')
  })

  describe('OneCoreClient initialization', () => {
    it('debe iniciar con estado connected por inicializacion automatica', () => {
      // Lazy initialization: getStatus() inicializa automáticamente el cliente
      // si never fue llamado initialize(), garantizando que el estado sea 'connected'
      // antes de que los handlers lo usen. Esto soluciona la causa raíz detectada
      // en la auditoría: initialize() nunca se llamaba en producción, dejando el
      // cliente permanentemente en estado 'disconnected'.
      expect(client.getStatus()).toBe('connected')
    })

    it('debe tener clientId configurado', () => {
      expect(client.clientId).toBe('one-client-test')
    })

    it('debe tener version por defecto', () => {
      expect(client.version).toBe('0.2.0-next')
    })
  })

  describe('OneCoreClient configure', () => {
    it('debe cambiar a connected después de initialize', async () => {
      const config = {
        endpoint: 'http://core.local:3000',
        coreVersion: '1.0.0',
        timeout: 30000,
        resourceId: 'RES-001',
        oneService: 'Deployment',
      }
      await client.initialize(config)
      expect(client.getStatus()).toBe('connected')
    })

    it('debe actualizar config después de initialize', async () => {
      const config = {
        endpoint: 'http://core.local:3000',
        coreVersion: '1.0.0',
        timeout: 30000,
      }
      await client.initialize(config)
      expect(client.config).toEqual(expect.objectContaining(config))
    })
  })

  describe('OneCoreClient status management', () => {
    it('debe permitir setStatus y getStatus', () => {
      client.setStatus('connected' as any)
      expect(client.getStatus()).toBe('connected')
    })

    it('debe mantener estados válidos', () => {
      expect(['disconnected', 'connecting', 'connected', 'disconnecting']).toContain(client.getStatus())
    })
  })
})