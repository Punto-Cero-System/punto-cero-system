/**
 * System AI Contract Requests
 * Extiende los contratos core neutrales con payloads específicos de system AI.
 * No crea nuevos contratos Core - reutiliza RuntimeRequest/RuntimeResponse.
 */
export interface SystemAIRequest extends Record<string, unknown> {
  /** Identificador de la solicitud system AI */
  aiReference: string;
  /** Tipo de operación system AI */
  aiOperation: string;
  /** Contexto del modelo */
  modelContext?: Record<string, unknown>;
  /** Datos del modelo (payload opcional) */
  aiPayload?: Record<string, unknown>;
}

/**
 * System AI Contract Response
 * Extiende los contratos core neutrales con respuestas específicas de system AI.
 */
export interface SystemAIResponse extends Record<string, unknown> {
  /** Identificador de la respuesta system AI */
  aiReference: string;
  /** Estado de la operación system AI */
  aiStatus: 'success' | 'error' | 'pending' | 'training' | 'inference';
  /** Mensaje de resultado */
  message?: string;
  /** Datos del modelo retornados */
  aiData?: Record<string, unknown>;
}