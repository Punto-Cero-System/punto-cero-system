/**
 * ConsumerRegistrationContract - Contrato genérico de registro de consumer para Pipeline Runtime Foundation.
 * Versión: 1.0.0
 * Status: Foundation - contracts only, no business logic
 */

export interface ConsumerRegistrationContract {
  /** Identificador único del consumer asignado por el sistema */
  consumerId: string;
  /** Tipo de consumer del catálogo oficial del Runtime */
  consumerType: 'legal' | 'medical' | 'business' | 'one' | 'system-ai';
  /** Nombre humano del consumer */
  consumerName: string;
  /** Versión del consumer declarada por el mismo */
  version: string;
  /** Capabilities declaradas por el consumer (solo declaración, sin ejecución) */
  capabilities: string[];
  /** Metadatos adicionales del consumer (opcionales) */
  metadata?: Record<string, unknown>;
}