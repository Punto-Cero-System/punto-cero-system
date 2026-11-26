/** Legal Adapter - Punto Cero System
 * Adaptador consumidor para vertical Legal.
 * Construido reutilizando el patrón certificado del One Adapter.
 * Dependencias: solo contratos certificados y clients.
 *
 * Arquitectura: Core L1 ↔ Legal Adapter ↔ Sistema Legal
 * - Core contracts: reutiliza RuntimeRequest/RuntimeResponse de runtime-contracts
 * - Core Client: LegalCoreClient reutiliza CoreClient interface
 * - Translators: traducciones Core↔Legal
 * - Handlers: lógica específica del dominio legal
 * - Events: publisher de eventos legal
 * - Identity: integration through Core Client
 * - Authorization: integration through Core Client
 * - Context: integration through Core Client
 * - Capability: integration through Core Client
 */

export { LegalCoreClient } from './core-client'
export type { LegalCoreClientConfig } from './core-client'

export { LegalRequest, LegalResponse } from './contracts'
export type { LegalRequest, LegalResponse } from './contracts'

export { LegalEventGenerated, LegalEventType } from './contracts/events/legal-event'
export type { LegalEventGenerated, LegalEventType } from './contracts/events/legal-event'

export { LegalOrderHandler, LegalCaseHandler, LegalClientHandler, LegalDocumentHandler } from './handlers/legal-handler'

export { translateCoreToLegalRequest, translateLegalToCoreRequest, translateCoreToLegalResponse, translateLegalToCoreResponse } from './translators/legal-translator'

export { publishCaseEvent, publishClientEvent, publishDocumentEvent, publishLegalEvent, publishLegalEventType } from './events/legal-events'

/** Metadata del adapter legal */
export const LegalAdapterMetadata = {
  name: 'legal-adapter',
  version: '1.0.0',
  vertical: 'legal',
  contractVersion: '1.0.0',
  description: 'Punto Cero System - Legal Adapter',
  certified: true,
  referenceAdapter: 'one-adapter',
} as const