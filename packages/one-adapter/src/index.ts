/**
 * One Adapter - Punto Cero System
 * Adaptador consumidor para vertical One.
 * Construido reutilizando el patrón certificado del Legal Adapter.
 * Dependencias: solo contratos certificados y clients.
 *
 * Arquitectura: Core L1 ↔ One Adapter ↔ Sistema One
 * - Core contracts: reutiliza RuntimeRequest/RuntimeResponse de runtime-contracts
 * - Core Client: OneCoreClient reutiliza CoreClient interface
 * - Translators: traducciones Core↔One
 * - Handlers: lógica específica del dominio one
 * - Events: publisher de eventos one
 * - Identity: integration through Core Client
 * - Authorization: integration through Core Client
 * - Context: integration through Core Client
 * - Capability: integration through Core Client
 */

export { OneCoreClient } from './core-client'
export type { OneCoreClientConfig } from './core-client'

export { OneRequest, OneResponse } from './contracts'
export type { OneRequest, OneResponse } from './contracts'

export { OneEventGenerated, OneEventType } from './contracts/events/one-event'
export type { OneEventGenerated, OneEventType } from './contracts/events/one-event'

export { OneDeploymentHandler, OneActivationHandler, OneDeactivationHandler, OneMonitoringHandler } from './handlers/one-handler'

export { translateCoreToOneRequest, translateOneToCoreRequest, translateCoreToOneResponse, translateOneToCoreResponse } from './translators/one-translator'

export { publishDeploymentEvent, publishActivationEvent, publishDeactivationEvent, publishMonitoringEvent, publishOneEvent } from './events/one-events'

/** Metadata del adapter one */
export const OneAdapterMetadata = {
  name: 'one-adapter',
  version: '1.0.0',
  vertical: 'one',
  contractVersion: '1.0.0',
  description: 'Punto Cero System - One Adapter',
  certified: true,
  referenceAdapter: 'legal-adapter',
} as const