/* Medical Adapter - Core Client Tests
 * Tests para el Core Client médico.
 * Reutiliza la implementación CoreClient sin modificar packages/core-client.
 */

import { MedicalCoreClient } from '../../../../src/core-client'

describe('Medical Adapter - Core Client', () => {
  let client: MedicalCoreClient

  beforeEach(() => {
    client = new MedicalCoreClient('medical-client-test')
  })

  describe('MedicalCoreClient initialization', () => {
    it('debe inicializar con estado disconnected', () => {
      expect(client.getStatus()).toBe('disconnected')
    })

    it('debe tener clientId configurado', () => {
      expect(client.clientId).toBe('medical-client-test')
    })

    it('debe tener version por defecto', () => {
      expect(client.version).toBe('0.2.0-next')
    })
  })

  describe('MedicalCoreClient configure', () => {
    it('debe cambiar a connected después de initialize', async () => {
      const config = {
        endpoint: 'http://core.local:3000',
        coreVersion: '1.0.0',
        timeout: 30000,
        patientId: 'P-123',
        medicalFacility: 'Hospital Central',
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

  describe('MedicalCoreClient status management', () => {
    it('debe permitir setStatus y getStatus', () => {
      client.setStatus('connected' as any)
      expect(client.getStatus()).toBe('connected')
    })

    it('debe mantener estados válidos', () => {
      expect(['disconnected', 'connecting', 'connected', 'disconnecting']).toContain(client.getStatus())
    })
  })
})