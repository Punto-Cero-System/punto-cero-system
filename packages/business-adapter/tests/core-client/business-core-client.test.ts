/* Business Adapter - Core Client Tests
 * Tests para el Core Client business.
 * Reutiliza la implementación CoreClient sin modificar packages/core-client.
 */

import { MedicalCoreClient } from '../../../../src/core-client'

describe('Business Adapter - Core Client', () => {
  let client: any

  beforeEach(() => {
    client = new (await import('../../../../src/core-client')).MedicalCoreClient('business-client-test')
  })

  describe('BusinessCoreClient initialization', () => {
    it('debe inicializar con estado disconnected', () => {
      expect(client.getStatus()).toBe('disconnected')
    })

    it('debe tener clientId configurado', () => {
      expect(client.clientId).toBe('business-client-test')
    })

    it('debe tener version por defecto', () => {
      expect(client.version).toBe('0.2.0-next')
    })
  })

  describe('BusinessCoreClient configure', () => {
    it('debe cambiar a connected después de initialize', async () => {
      const config = {
        endpoint: 'http://core.local:3000',
        coreVersion: '1.0.0',
        timeout: 30000,
        organizationId: 'ORG-001',
        businessUnit: 'Sales',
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

  describe('BusinessCoreClient status management', () => {
    it('debe permitir setStatus y getStatus', () => {
      client.setStatus('connected' as any)
      expect(client.getStatus()).toBe('connected')
    })

    it('debe mantener estados válidos', () => {
      expect(['disconnected', 'connecting', 'connected', 'disconnecting']).toContain(client.getStatus())
    })
  })
})