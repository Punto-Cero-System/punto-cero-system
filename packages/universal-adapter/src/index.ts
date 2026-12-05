export * from './models'
export { RuntimeUniversalAdapter } from './adapter/RuntimeUniversalAdapter'
export type { CapabilityResolution, RuntimeRequest } from 'punto-cero-runtime-contracts'

/** @deprecated Use RuntimeUniversalAdapter. Will be removed in v1.0. */
export { RuntimeUniversalAdapter as UniversalAdapter } from './adapter/RuntimeUniversalAdapter'
/** @deprecated Use RuntimeUniversalAdapter. Will be removed in v1.0. */
export { RuntimeUniversalAdapter as DefaultUniversalAdapter } from './adapter/RuntimeUniversalAdapter'
