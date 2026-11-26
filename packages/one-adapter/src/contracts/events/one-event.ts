/**
 * One Contract Events
 * Eventos del dominio one que fluyen a través del adapter.
 * Reutiliza la estructura RuntimeNotification con semantics de one.
 */
export const enum OneEventType {
  DEPLOYMENT = 'deployment',
  ACTIVATION = 'activation',
  DEACTIVATION = 'deactivation',
  MONITORING = 'monitoring',
  ALERT = 'alert',
}

export interface OneEventGenerated {
  /** Referencia única del evento */
  eventId: string;
  /** Tipo de evento */
  eventType: OneEventType;
  /** Referencia al execution/reference */
  executionReference: string;
  /** Contexto del usuario */
  userContext: Record<string, unknown>;
  /** Payload del evento one */
  onePayload: Record<string, unknown>;
  /** Estado del evento */
  state: 'pending' | 'processed' | 'error' | 'acknowledged';
  /** Metadatos adicionales */
  metadata?: Record<string, unknown>;
}