/**
 * Medical Handlers
 * Handlers propios del dominio médico.
 * Procesan requests médicos y generan responses/Events.
 * Reutilizan la infraestructura Core pero implementan lógica específica de medical.
 */

import { MedicalRequest, MedicalResponse, MedicalEventGenerated, MedicalEventType } from '../contracts'
import { RuntimeRequest, RuntimeResponse, RuntimeContext, RuntimeIdentity, RuntimeAuthorization, RuntimeCapability, RuntimeAudit, RuntimeNotification, RuntimeExecution, ExecutionStage, ExecutionStatus, AuthorizationDecision, ConsumerType, CapabilityState } from 'runtime-contracts'
import { MedicalCoreClient } from '../core-client'

/**
 * Handler para operaciones de diagnóstico médico
 * Procesa solicitudes de diagnóstico y genera eventos de diagnóstico
 */
export class MedicalDiagnosisHandler {
  private client: MedicalCoreClient

  constructor(client: MedicalCoreClient) {
    this.client = client
  }

  public async handleDiagnosisRequest(request: MedicalRequest): Promise<MedicalResponse> {
    // Validar que el cliente esté conectado
    if (this.client.getStatus() !== 'connected') {
      throw new Error('Core client no está conectado')
    }

    // Construir response usando la estructura core reutilizada
    const response: MedicalResponse = {
      medicalReference: request.medicalReference || 'unknown',
      medicalStatus: 'success',
      message: 'Diagnóstico procesado exitosamente',
    }

    // Generar evento de diagnóstico
    const diagnosisEvent: MedicalEventGenerated = {
      eventId: `diag-${request.medicalReference || 'unknown'}`,
      eventType: MedicalEventType.DIAGNOSIS,
      executionReference: `exec-${Date.now()}`,
      patientContext: request.patientContext || {},
      clinicalPayload: request.clinicalPayload || {},
      state: 'processed',
    }

    // Publicar evento (usando el publisher que veremos después)
    this.publishDiagnosisEvent(diagnosisEvent)

    return response
  }

  private publishDiagnosisEvent(event: MedicalEventGenerated): void {
    // Publicar evento en el sistema
    const notification: RuntimeNotification = {
      contract_version: '1.0.0',
      notification_reference: event.eventId,
      state: event.state,
    }
    // En un sistema real, esto iría a un message broker o event bus
    console.log('Medical Diagnosis Event Published:', event.eventId, event.eventType)
  }
}

/**
 * Handler para operaciones de tratamiento médico
 * Procesa solicitudes de tratamiento y genera eventos de tratamiento
 */
export class MedicalTreatmentHandler {
  private client: MedicalCoreClient

  constructor(client: MedicalCoreClient) {
    this.client = client
  }

  public async handleTreatmentRequest(request: MedicalRequest): Promise<MedicalResponse> {
    if (this.client.getStatus() !== 'connected') {
      throw new Error('Core client no está conectado')
    }

    const response: MedicalResponse = {
      medicalReference: request.medicalReference || 'unknown',
      medicalStatus: 'success',
      message: 'Tratamiento procesado exitosamente',
    }

    const treatmentEvent: MedicalEventGenerated = {
      eventId: `treat-${request.medicalReference || 'unknown'}`,
      eventType: MedicalEventType.TREATMENT,
      executionReference: `exec-${Date.now()}`,
      patientContext: request.patientContext || {},
      clinicalPayload: request.clinicalPayload || {},
      state: 'processed',
    }

    this.publishTreatmentEvent(treatmentEvent)

    return response
  }

  private publishTreatmentEvent(event: MedicalEventGenerated): void {
    const notification: RuntimeNotification = {
      contract_version: '1.0.0',
      notification_reference: event.eventId,
      state: event.state,
    }
    console.log('Medical Treatment Event Published:', event.eventId, event.eventType)
  }
}

/**
 * Handler para operaciones de procedimiento médico
 * Procesa solicitudes de procedimiento y genera eventos de procedimiento
 */
export class MedicalProcedureHandler {
  private client: MedicalCoreClient

  constructor(client: MedicalCoreClient) {
    this.client = client
  }

  public async handleProcedureRequest(request: MedicalRequest): Promise<MedicalResponse> {
    if (this.client.getStatus() !== 'connected') {
      throw new Error('Core client no está conectado')
    }

    const response: MedicalResponse = {
      medicalReference: request.medicalReference || 'unknown',
      medicalStatus: 'success',
      message: 'Procedimiento procesado exitosamente',
    }

    const procedureEvent: MedicalEventGenerated = {
      eventId: `proc-${request.medicalReference || 'unknown'}`,
      eventType: MedicalEventType.PROCEDURE,
      executionReference: `exec-${Date.now()}`,
      patientContext: request.patientContext || {},
      clinicalPayload: request.clinicalPayload || {},
      state: 'processed',
    }

    this.publishProcedureEvent(procedureEvent)

    return response
  }

  private publishProcedureEvent(event: MedicalEventGenerated): void {
    const notification: RuntimeNotification = {
      contract_version: '1.0.0',
      notification_reference: event.eventId,
      state: event.state,
    }
    console.log('Medical Procedure Event Published:', event.eventId, event.eventType)
  }
}