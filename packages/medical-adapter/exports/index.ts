/**
 * Medical Adapter - Package Exports
 * Exportes públicos del paquete medical-adapter.
 * Mismo patrón que legal-adapter exports.
 */

export * from '../src/index'
export * from '../src/core-client'
export * from '../src/contracts'
export * from '../src/contracts/requests'
export * from '../src/contracts/responses'
export * from '../src/contracts/events'
export * from '../src/handlers/medical-handler'
export * from '../src/translators/medical-translator'
export * from '../src/events/medical-events'

/** Versión del package */
export const packageVersion = '1.0.0'

/** Tipo vertical */
export type VerticalType = 'legal' | 'medical' | 'business' | 'one'

/** Estado del adapter */
export const AdapterStatus = {
  REGISTERED: 'registered' as const,
  VALIDATED: 'validated' as const,
  AVAILABLE: 'available' as const,
  CONNECTED: 'connected' as const,
  REJECTED: 'rejected' as const,
  DISCONNECTED: 'disconnected' as const,
} as const

export type AdapterStatus = typeof AdapterStatus[keyof typeof AdapterStatus]