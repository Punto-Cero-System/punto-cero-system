/**
 * One Contract Responses
 * Extiende los contratos core neutrales con payloads específicos de one.
 * No crea nuevos contratos Core - reutiliza RuntimeResponse.
 */
export interface OneEvent {
  /** Referencia al evento */
  eventReference: string;
  /** Tipo de evento one */
  eventType: 'deployment' | 'activation' | 'deactivation' | 'monitoring' | 'alert';
  /** Contexto del evento */
  eventContext: Record<string, unknown>;
  /** Datos del evento */
  eventPayload: Record<string, unknown>;
  /** Marca de tiempo */
  timestamp: string;
  /** Estado del evento */
  state: 'pending' | 'processed' | 'error' | 'acknowledged';
}