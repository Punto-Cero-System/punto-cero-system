/**
 * System AI Contract Responses
 * Extiende los contratos core neutrales con payloads específicos de system AI.
 * No crea nuevos contratos Core - reutiliza RuntimeResponse.
 */
export interface SystemAIEvent {
  /** Referencia al evento */
  eventReference: string;
  /** Tipo de evento system AI */
  eventType: 'training' | 'inference' | 'model_update' | 'monitoring' | 'alert';
  /** Contexto del evento */
  eventContext: Record<string, unknown>;
  /** Datos del evento */
  eventPayload: Record<string, unknown>;
  /** Marca de tiempo */
  timestamp: string;
  /** Estado del evento */
  state: 'pending' | 'processed' | 'error' | 'acknowledged';
}