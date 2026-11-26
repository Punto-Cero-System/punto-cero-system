/**
 * Medical Contract Events
 * Eventos del dominio médico que fluyen a través del adapter.
 * Reutiliza la estructura RuntimeNotification con semantics médicos.
 */
export const enum MedicalEventType {
  DIAGNOSIS = 'diagnosis',
  TREATMENT = 'treatment',
  PROCEDURE = 'procedure',
  OBSERVATION = 'observation',
  ALERT = 'alert',
}

export interface MedicalEventGenerated {
  /** Referencia única del evento */
  eventId: string;
  /** Tipo de evento */
  eventType: MedicalEventType;
  /** Referencia al execution/reference */
  executionReference: string;
  /** Contexto del paciente */
  patientContext: Record<string, unknown>;
  /** Payload del evento clínico */
  clinicalPayload: Record<string, unknown>;
  /** Estado del evento */
  state: 'pending' | 'processed' | 'error' | 'acknowledged';
  /** Metadatos adicionales */
  metadata?: Record<string, unknown>;
}