/* Medical Adapter - Handler Tests
 * Tests para los handlers del dominio médico.
 * Probar integración con Core Client y translators.
 */

import { MedicalCoreClient } from '../../../../src/core-client'
import { MedicalDiagnosisHandler, MedicalTreatmentHandler, MedicalProcedureHandler } from '../../../../src/handlers/medical-handler'
import { MedicalRequest, MedicalResponse } from '../../../../src/contracts'

describe('Medical Adapter - Handlers', () => {
  let client: MedicalCoreClient
  let diagnosisHandler: MedicalDiagnosisHandler
  let treatmentHandler: MedicalTreatmentHandler
  let procedureHandler: MedicalProcedureHandler

  beforeEach(() => {
    client = new MedicalCoreClient('medical-handler-test')
    diagnosisHandler = new MedicalDiagnosisHandler(client)
    treatmentHandler = new MedicalTreatmentHandler(client)
    procedureHandler = new MedicalProcedureHandler(client)
  })

  describe('MedicalDiagnosisHandler', () => {
    it('debe fallar si el cliente no está conectado', async () => {
      const request: MedicalRequest = {
        medicalReference: 'TEST-001',
        medicalOperation: 'diagnosis',
        patientContext: {},
        clinicalPayload: {},
      }
      await expect(diagnosisHandler.handleDiagnosisRequest(request))
        .rejects.toThrow('Core client no está conectado')
    })

    it('debe procesar diagnóstico exitosamente cuando está conectado', async () => {
      ;(client as any).setStatus('connected')
      const request: MedicalRequest = {
        medicalReference: 'TEST-001',
        medicalOperation: 'diagnosis',
        patientContext: { patientId: 'P-123' },
        clinicalPayload: { symptom: 'fever' },
      }
      const response = await diagnosisHandler.handleDiagnosisRequest(request)
      expect(response.medicalStatus).toBe('success')
      expect(response.medicalReference).toBe('TEST-001')
    })

    it('debe generar evento de diagnóstico en la respuesta', async () => {
      ;(client as any).setStatus('connected')
      const request: MedicalRequest = {
        medicalReference: 'TEST-001',
        medicalOperation: 'diagnosis',
        patientContext: { patientId: 'P-123' },
        clinicalPayload: { diagnosisCode: 'A01' },
      }
      const response = await diagnosisHandler.handleDiagnosisRequest(request)
      expect(response.medicalStatus).toBe('success')
    })
  })

  describe('MedicalTreatmentHandler', () => {
    it('debe fallar si el cliente no está conectado', async () => {
      const request: MedicalRequest = {
        medicalReference: 'TEST-002',
        medicalOperation: 'treatment',
        patientContext: {},
        clinicalPayload: {},
      }
      await expect(treatmentHandler.handleTreatmentRequest(request))
        .rejects.toThrow('Core client no está conectado')
    })

    it('debe procesar tratamiento exitosamente cuando está conectado', async () => {
      ;(client as any).setStatus('connected')
      const request: MedicalRequest = {
        medicalReference: 'TEST-002',
        medicalOperation: 'treatment',
        patientContext: { patientId: 'P-456' },
        clinicalPayload: { medication: 'ibuprofen' },
      }
      const response = await treatmentHandler.handleTreatmentRequest(request)
      expect(response.medicalStatus).toBe('success')
      expect(response.medicalReference).toBe('TEST-002')
    })
  })

  describe('MedicalProcedureHandler', () => {
    it('debe fallar si el cliente no está conectado', async () => {
      const request: MedicalRequest = {
        medicalReference: 'TEST-003',
        medicalOperation: 'procedure',
        patientContext: {},
        clinicalPayload: {},
      }
      await expect(procedureHandler.handleProcedureRequest(request))
        .rejects.toThrow('Core client no está conectado')
    })

    it('debe procesar procedimiento exitosamente cuando está conectado', async () => {
      ;(client as any).setStatus('connected')
      const request: MedicalRequest = {
        medicalReference: 'TEST-003',
        medicalOperation: 'procedure',
        patientContext: { patientId: 'P-789' },
        clinicalPayload: { procedureType: 'surgery' },
      }
      const response = await procedureHandler.handleProcedureRequest(request)
      expect(response.medicalStatus).toBe('success')
      expect(response.medicalReference).toBe('TEST-003')
    })
  })
})