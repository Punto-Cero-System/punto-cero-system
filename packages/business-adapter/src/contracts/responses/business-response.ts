/**
 * Business Contract Responses
 * Extiende los contratos core neutrales con payloads específicos de business.
 * No crea nuevos contratos Core - reutiliza RuntimeResponse.
 */
export interface BusinessEvent {
  /** Referencia al evento */
  eventReference: string;
  /** Tipo de evento business */
  eventType: 'order' | 'transaction' | 'fulfillment' | 'notification' | 'alert';
  /** Contexto del evento */
  eventContext: Record<string, unknown>;
  /** Datos del evento */
  eventPayload: Record<string, unknown>;
  /** Marca de tiempo */
  timestamp: string;
  /** Estado del evento */
  state: 'pending' | 'processed' | 'error' | 'acknowledged';
}