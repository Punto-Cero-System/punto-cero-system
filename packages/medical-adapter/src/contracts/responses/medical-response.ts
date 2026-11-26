/**
 * Medical Contract Responses
 * Extiende los contratos core neutrales con payloads específicos de medical.
 * No crea nuevos contratos Core - reutiliza RuntimeResponse.
 */
export interface MedicalEvent {
  /** Referencia al evento */
  eventReference: string;
  /** Tipo de evento médico */
  eventType: 'diagnosis' | 'treatment' | 'procedure' | 'observation' | 'alert';
  /** Contexto del evento */
  eventContext: Record<string, unknown>;
  /** Datos del evento */
  eventPayload: Record<string, unknown>;
  /** Marca de tiempo */
  timestamp: string;
  /** Estado del evento */
  state: 'pending' | 'processed' | 'error' | 'acknowledged';
}