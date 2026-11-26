/* Medical Adapter - Contract Tests
 * Tests para los contratos médicos.
 * Reutiliza types de runtime-contracts sin modificarlos.
 */

import { MedicalRequest, MedicalResponse, MedicalEventGenerated, MedicalEventType } from '../../../../src/contracts'

describe('Medical Adapter - Contracts', () => {
  describe('MedicalRequest', () => {
    it('debe crear una MedicalRequest con campos obligatorios', () => {
      const request: MedicalRequest = {
        medicalReference: 'MED-001',
        medicalOperation: 'diagnosis',
        patientContext: { patientId: 'P-123' },
        clinicalPayload: { diagnosisCode: 'A01' },
      }
      expect(request.medicalReference).toBe('MED-001')
      expect(request.medicalOperation).toBe('diagnosis')
    })

    it('debe permitir patientContext opcional', () => {
      const request: MedicalRequest = {
        medicalReference: 'MED-002',
        medicalOperation: 'treatment',
      }
      expect(request.medicalReference).toBe('MED-002')
      expect(request.medicalOperation).toBe('treatment')
      expect(request.patientContext).toBeDefined()
    })
  })

  describe('MedicalResponse', () => {
    it('debe crear una MedicalResponse con campos obligatorios', () => {
      const response: MedicalResponse = {
        medicalReference: 'MED-001',
        medicalStatus: 'success',
        message: 'Test successful',
      }
      expect(response.medicalReference).toBe('MED-001')
      expect(response.medicalStatus).toBe('success')
      expect(response.message).toBe('Test successful')
    })

    it('debe permitir clinicalData opcional', () => {
      const response: MedicalResponse = {
        medicalReference: 'MED-001',
        medicalStatus: 'error',
        message: 'Error occurred',
        clinicalData: { code: 'E-01' },
      }
      expect(response.clinicalData).toBeDefined()
    })
  })

  describe('MedicalEventGenerated', () => {
    it('debe crear un MedicalEventGenerated con campos obligatorios', () => {
      const event: MedicalEventGenerated = {
        eventId: 'evt-001',
        eventType: MedicalEventType.DIAGNOSIS,
        executionReference: 'exec-001',
        patientContext: { patientId: 'P-123' },
        clinicalPayload: { diagnosis: 'A01' },
        state: 'processed',
      }
      expect(event.eventId).toBe('evt-001')
      expect(event.eventType).toBe(MedicalEventType.DIAGNOSIS)
    })

    it('debe aceptar otros tipos de evento', () => {
      const event: MedicalEventGenerated = {
        eventId: 'evt-002',
        eventType: MedicalEventType.TREATMENT,
        executionReference: 'exec-002',
        patientContext: {},
        clinicalPayload: {},
        state: 'pending',
      }
      expect(event.eventType).toBe(MedicalEventType.TREATMENT)
    })
  })
})