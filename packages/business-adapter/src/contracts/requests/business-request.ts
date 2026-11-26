/**
 * Business Contract Requests
 * Extiende los contratos core neutrales con payloads específicos de business.
 * No crea nuevos contratos Core - reutiliza RuntimeRequest/RuntimeResponse.
 */
export interface BusinessRequest extends Record<string, unknown> {
  /** Identificador de la solicitud business */
  businessReference: string;
  /** Tipo de operación business */
  businessOperation: string;
  /** Contexto organizacional */
  organizationalContext?: Record<string, unknown>;
  /** Datos operativos (payload opcional) */
  operationalPayload?: Record<string, unknown>;
}

/**
 * Business Contract Response
 * Extiende los contratos core neutrales con respuestas específicas de business.
 */
export interface BusinessResponse extends Record<string, unknown> {
  /** Identificador de la respuesta business */
  businessReference: string;
  /** Estado de la operación business */
  businessStatus: 'success' | 'error' | 'pending';
  /** Mensaje de resultado */
  message?: string;
  /** Datos operativos retornados */
  operationalData?: Record<string, unknown>;
}