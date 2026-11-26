/**
 * System AI Adapter - Punto Cero System
 * Adaptador consumidor para vertical System AI.
 * Construido reutilizando el patrón certificado del Legal Adapter.
 * Dependencias: solo contratos certificados y clients.
 *
 * Arquitectura: Core L1 ↔ System AI Adapter ↔ Sistema System AI
 * - Core contracts: reutiliza RuntimeRequest/RuntimeResponse de runtime-contracts
 * - Core Client: SystemAIClient reutiliza CoreClient interface
 * - Translators: traducciones Core↔System AI
 * - Handlers: lógica específica del dominio system AI
 * - Events: publisher de eventos system AI
 * - Identity: integration through Core Client
 * - Authorization: integration through Core Client
 * - Context: integration through Core Client
 * - Capability: integration through Core Client
 */

export { SystemAIClient } from './core-client'
export type { SystemAIClientConfig } from './core-client'

export { SystemAIRequest, SystemAIResponse } from './contracts'
export type { SystemAIRequest, SystemAIResponse } from './contracts'

export { SystemAIEventGenerated, SystemAIEventType } from './contracts/events/system-ai-event'
export type { SystemAIEventGenerated, SystemAIEventType } from './contracts/events/system-ai-event'

export { SystemAITrainingHandler, SystemAIInferenceHandler, SystemAIModelUpdateHandler, SystemAIMonitoringHandler } from './handlers/system-ai-handler'

export { translateCoreToSystemAIRequest, translateSystemAIToCoreRequest, translateCoreToSystemAIResponse, translateSystemAIToCoreResponse } from './translators/system-ai-translator'

export { publishTrainingEvent, publishInferenceEvent, publishModelUpdateEvent, publishMonitoringEvent, publishSystemAIEvent } from './events/system-ai-events'

/** Metadata del adapter system AI */
export const SystemAIAdapterMetadata = {
  name: 'system-ai-adapter',
  version: '1.0.0',
  vertical: 'system-ai',
  contractVersion: '1.0.0',
  description: 'Punto Cero System - System AI Adapter',
  certified: true,
  referenceAdapter: 'legal-adapter',
} as const