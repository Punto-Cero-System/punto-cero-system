/**
 * Business Contract Events
 * Eventos del dominio business que fluyen a través del adapter.
 * Reutiliza la estructura RuntimeNotification con semantics de business.
 */
export const enum BusinessEventType {
  ORDER = 'order',
  TRANSACTION = 'transaction',
  FULFILLMENT = 'fulfillment',
  NOTIFICATION = 'notification',
  ALERT = 'alert',
}

export interface BusinessEventGenerated {
  /** Referencia única del evento */
  eventId: string;
  /** Tipo de evento */
  eventType: BusinessEventType;
  /** Referencia al execution/reference */
  executionReference: string;
  /** Contexto organizacional */
  organizationalContext: Record<string, unknown>;
  /** Payload del evento business */
  operationalPayload: Record<string, unknown>;
  /** Estado del evento */
  state: 'pending' | 'processed' | 'error' | 'acknowledged';
  /** Metadatos adicionales */
  metadata?: Record<string, unknown>;
}