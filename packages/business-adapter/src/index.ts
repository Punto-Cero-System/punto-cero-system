/**
 * Business Adapter - Punto Cero System
 * Adaptador consumidor para vertical Business.
 * Construido reutilizando el patrón certificado del Legal Adapter.
 * Dependencias: solo contratos certificados y clients.
 *
 * Arquitectura: Core L1 ↔ Business Adapter ↔ Sistema Business
 * - Core contracts: reutiliza RuntimeRequest/RuntimeResponse de runtime-contracts
 * - Core Client: BusinessCoreClient reutiliza CoreClient interface
 * - Translators: traducciones Core↔Business
 * - Handlers: lógica específica del dominio business
 * - Events: publisher de eventos business
 * - Identity: integration through Core Client
 * - Authorization: integration through Core Client
 * - Context: integration through Core Client
 * - Capability: integration through Core Client
 */

export { BusinessCoreClient } from './core-client'
export type { BusinessCoreClientConfig } from './core-client'

export { BusinessRequest, BusinessResponse } from './contracts'
export type { BusinessRequest, BusinessResponse } from './contracts'

export { BusinessEventGenerated, BusinessEventType } from './contracts/events/business-event'
export type { BusinessEventGenerated, BusinessEventType } from './contracts/events/business-event'

export { BusinessOrderHandler, BusinessTransactionHandler, BusinessFulfillmentHandler, BusinessNotificationHandler } from './handlers/business-handler'

export { translateCoreToBusinessRequest, translateBusinessToCoreRequest, translateCoreToBusinessResponse, translateBusinessToCoreResponse } from './translators/business-translator'

export { publishOrderEvent, publishTransactionEvent, publishFulfillmentEvent, publishNotificationEvent, publishBusinessEvent } from './events/business-events'

/** Metadata del adapter business */
export const BusinessAdapterMetadata = {
  name: 'business-adapter',
  version: '1.0.0',
  vertical: 'business',
  contractVersion: '1.0.0',
  description: 'Punto Cero System - Business Adapter',
  certified: true,
  referenceAdapter: 'legal-adapter',
} as const