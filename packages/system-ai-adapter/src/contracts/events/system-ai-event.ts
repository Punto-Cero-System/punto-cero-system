/**
 * System AI Contract Events
 * Eventos del dominio system AI que fluyen a través del adapter.
 * Reutiliza la estructura RuntimeNotification con semantics de system AI.
 */
export const enum SystemAIEventType {
  TRAINING = 'training',
  INFERENCE = 'inference',
  MODEL_UPDATE = 'model_update',
  MONITORING = 'monitoring',
  ALERT = 'alert',
}

export interface SystemAIEventGenerated {
  /** Referencia única del evento */
  eventId: string;
  /** Tipo de evento */
  eventType: SystemAIEventType;
  /** Referencia al execution/reference */
  executionReference: string;
  /** Contexto del modelo */
  modelContext: Record<string, unknown>;
  /** Payload del evento system AI */
  aiPayload: Record<string, unknown>;
  /** Estado del evento */
  state: 'pending' | 'processed' | 'error' | 'acknowledged';
  /** Metadatos adicionales */
  metadata?: Record<string, unknown>;
}