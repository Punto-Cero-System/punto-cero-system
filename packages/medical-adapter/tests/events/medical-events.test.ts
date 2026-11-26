/* Medical Adapter - Events Tests
 * Tests para el publisher de eventos médicos.
 * Reutiliza RuntimeNotification sin modificarlo.
 */

import { RuntimeNotification } from 'runtime-contracts'
import { publishDiagnosisEvent, publishTreatmentEvent, publishProcedureEvent, publishMedicalEvent } from '../../../../src/events/medical-events'
import { MedicalEventGenerated, MedicalEventType } from '../../../../src/contracts/events/medical-event'

describe('Medical Adapter - Events', () => {
  const diagnosisEvent: MedicalEventGenerated = {
    eventId: 'evt-diag-001',
    eventType: MedicalEventType.DIAGNOSIS,
    executionReference: 'exec-001',
    patientContext: { patientId: 'P-123' },
    clinicalPayload: { diagnosisCode: 'A01' },
    state: 'processed',
  }

  const treatmentEvent: MedicalEventGenerated = {
    eventId: 'evt-treat-001',
    eventType: MedicalEventType.TREATMENT,
    executionReference: 'exec-002',
    patientContext: { patientId: 'P-456' },
    clinicalPayload: { treatmentCode: 'T01' },
    state: 'pending',
  }

  const procedureEvent: MedicalEventGenerated = {
    eventId: 'evt-proc-001',
    eventType: MedicalEventType.PROCEDURE,
    executionReference: 'exec-003',
    patientContext: { patientId: 'P-789' },
    clinicalPayload: { procedureType: 'surgery' },
    state: 'error',
  }

  describe('publishDiagnosisEvent', () => {
    it('debe crear una notification con el eventId correcto', () => {
      const notification = publishDiagnosisEvent(diagnosisEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-diag-001')
      expect(notification.state).toBe('processed')
      expect(notification.contract_version).toBe('1.0.0')
    })
  })

  describe('publishTreatmentEvent', () => {
    it('debe crear una notification con el eventId correcto', () => {
      const notification = publishTreatmentEvent(treatmentEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-treat-001')
      expect(notification.state).toBe('pending')
    })
  })

  describe('publishProcedureEvent', () => {
    it('debe crear una notification con el eventId correcto', () => {
      const notification = publishProcedureEvent(procedureEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-proc-001')
      expect(notification.state).toBe('error')
    })
  })

  describe('publishMedicalEvent', () => {
    it('debe publicar evento de diagnóstico y retornar notification', () => {
      const notification = publishMedicalEvent(diagnosisEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-diag-001')
    })

    it('debe publicar evento de tratamiento', () => {
      const notification = publishMedicalEvent(treatmentEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-treat-001')
    })

    it('debe publicar evento de procedimiento', () => {
      const notification = publishMedicalEvent(procedureEvent)
      expect(notification).toBeDefined()
      expect(notification.notification_reference).toBe('evt-proc-001')
    })
  })
})