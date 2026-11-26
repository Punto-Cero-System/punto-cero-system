/* Medical Adapter - Translator Tests
 * Tests para los traductores Core <-> Consumer médico.
 * Reutiliza tipos de runtime-contracts sin modificarlos.
 */

import { RuntimeRequest, RuntimeResponse } from 'runtime-contracts'
import { translateCoreToMedicalRequest, translateMedicalToCoreRequest, translateCoreToMedicalResponse, translateMedicalToCoreResponse } from '../../../../src/translators/medical-translator'
import { MedicalRequest, MedicalResponse } from '../../../../src/contracts'

describe('Medical Adapter - Translators', () => {
  const coreRequest: RuntimeRequest = {
    request_id: 'REQ-001',
    consumer_id: 'medical-1',
    consumer_type: 'medical',
    identity_reference: 'id-123',
    capability_reference: 'cap-001',
    action: 'diagnosis',
    payload: { symptom: 'fever', duration: '2days' },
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
      tenant: 'medical',
      workspace: 'medical-workspace',
      organization: 'hospital-org',
      vertical: 'medical',
      environment: 'production',
    },
    authorization: { decision: 'ALLOW', scopes: ['read'], roles: ['doctor'] },
    capability: { capability_reference: 'cap-001', state: 'resolved', allowed: true },
    audit: undefined,
    notification: undefined,
    error: null,
  }

  describe('translateCoreToMedicalRequest', () => {
    it('debe traducir un RuntimeRequest a MedicalRequest', () => {
      const medicalRequest = translateCoreToMedicalRequest(coreRequest)
      expect(medicalRequest).toBeDefined()
      expect(medicalRequest.medicalReference).toBe('REQ-001')
      expect(medicalRequest.medicalOperation).toBe('diagnosis')
    })

    it('debe incluir consumerType en clinicalPayload', () => {
      const medicalRequest = translateCoreToMedicalRequest(coreRequest)
      expect(medicalRequest.clinicalPayload).toBeDefined()
      expect(medicalRequest.clinicalPayload?.consumerType).toBe('medical')
    })
  })

  describe('translateMedicalToCoreRequest', () => {
    it('debe traducir un MedicalRequest a RuntimeRequest', () => {
      const medicalRequest: MedicalRequest = {
        medicalReference: 'MED-001',
        medicalOperation: 'diagnosis',
        patientContext: { patientId: 'P-123' },
        clinicalPayload: { diagnosisCode: 'A01' },
      }
      const runtimeRequest = translateMedicalToCoreRequest(medicalRequest)
      expect(runtimeRequest).toBeDefined()
      expect(runtimeRequest.id).toBe('MED-001')
      expect(runtimeRequest.operation).toBe('diagnosis')
    })

    it('debe preservar patientContext en el payload', () => {
      const medicalRequest: MedicalRequest = {
        medicalReference: 'MED-001',
        medicalOperation: 'treatment',
        patientContext: { patientId: 'P-456' },
        clinicalPayload: { treatmentCode: 'T01' },
      }
      const runtimeRequest = translateMedicalToCoreRequest(medicalRequest)
      expect(runtimeRequest.context).toBeDefined()
    })
  })

  describe('translateCoreToMedicalResponse', () => {
    it('debe traducir un RuntimeResponse a MedicalResponse', () => {
      const medicalResponse = translateCoreToMedicalResponse(coreResponse)
      expect(medicalResponse).toBeDefined()
      expect(medicalResponse.medicalReference).toBe('EXEC-001')
      expect(medicalResponse.medicalStatus).toBe('success')
    })

    it('debe mapear success a medicalStatus', () => {
      const negativeResponse: RuntimeResponse = {
        ...coreResponse,
        success: false,
        execution_state: 'failed',
        error: 'Service unavailable',
      }
      const medicalResponse = translateCoreToMedicalResponse(negativeResponse)
      expect(medicalResponse.medicalStatus).toBe('error')
    })
  })

  describe('translateMedicalToCoreResponse', () => {
    it('debe traducir un MedicalResponse a RuntimeResponse', () => {
      const medicalResponse: MedicalResponse = {
        medicalReference: 'EXEC-001',
        medicalStatus: 'success',
        message: 'Operation successful',
        clinicalData: { decision: 'ALLOW' },
      }
      const runtimeResponse = translateMedicalToCoreResponse(medicalResponse)
      expect(runtimeResponse).toBeDefined()
      expect(runtimeResponse.success).toBe(true)
      expect(runtimeResponse.execution_state).toBe('completed')
    })

    it('debe incluir identity cuándo hay clinicalData', () => {
      const medicalResponse: MedicalResponse = {
        medicalReference: 'EXEC-001',
        medicalStatus: 'success',
        clinicalData: {
          identity_reference: 'patient-123',
          identity_state: 'active',
          verified: true,
        },
      }
      const runtimeResponse = translateMedicalToCoreResponse(medicalResponse)
      expect(runtimeResponse.identity).toBeDefined()
      expect(runtimeResponse.identity?.identity_reference).toBe('patient-123')
    })

    it('debe incluir authorization cuándo hay clinicalData', () => {
      const medicalResponse: MedicalResponse = {
        medicalReference: 'EXEC-001',
        medicalStatus: 'success',
        clinicalData: { decision: 'ALLOW', scopes: ['read'], roles: ['doctor'] },
      }
      const runtimeResponse = translateMedicalToCoreResponse(medicalResponse)
      expect(runtimeResponse.authorization).toBeDefined()
      expect(runtimeResponse.authorization?.decision).toBe('ALLOW')
    })
  })
})