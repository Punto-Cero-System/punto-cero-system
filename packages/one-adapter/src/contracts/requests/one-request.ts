/**
 * One Contract Requests
 * Extiende los contratos core neutrales con payloads específicos de one.
 * No crea nuevos contratos Core - reutiliza RuntimeRequest/RuntimeResponse.
 */
export interface OneRequest extends Record<string, unknown> {
  /** Identificador de la solicitud one */
  oneReference: string;
  /** Tipo de operación one */
  oneOperation: string;
  /** Contexto del usuario */
  userContext?: Record<string, unknown>;
  /** Datos operativos (payload opcional) */
  onePayload?: Record<string, unknown>;
}

/**
 * One Contract Response
 * Extiende los contratos core neutrales con respuestas específicas de one.
 */
export interface OneResponse extends Record<string, unknown> {
  /** Identificador de la respuesta one */
  oneReference: string;
  /** Estado de la operación one */
  oneStatus: 'success' | 'error' | 'pending';
  /** Mensaje de resultado */
  message?: string;
  /** Datos operativos retornados */
  oneData?: Record<string, unknown>;
}