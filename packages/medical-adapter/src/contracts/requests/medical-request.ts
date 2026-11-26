/**
 * Medical Contract Requests
 * Extiende los contratos core neutrales con payloads específicos de medical.
 * No crea nuevos contratos Core - reutiliza RuntimeRequest/RuntimeResponse.
 */
export interface MedicalRequest extends Record<string, unknown> {
  /** Identificador de la solicitud medical */
  medicalReference: string;
  /** Tipo de operación medical */
  medicalOperation: string;
  /** Contexto del paciente */
  patientContext?: Record<string, unknown>;
  /** Datos clínicos (payload opcional) */
  clinicalPayload?: Record<string, unknown>;
}

/**
 * Medical Contract Response
 * Extiende los contratos core neutrales con respuestas específicas de medical.
 */
export interface MedicalResponse extends Record<string, unknown> {
  /** Identificador de la respuesta medical */
  medicalReference: string;
  /** Estado de la operación médica */
  medicalStatus: 'success' | 'error' | 'pending';
  /** Mensaje de resultado */
  message?: string;
  /** Datos clínicos retornados */
  clinicalData?: Record<string, unknown>;
}