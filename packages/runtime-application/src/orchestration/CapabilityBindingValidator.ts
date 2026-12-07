import type { CapabilityResolution } from 'punto-cero-runtime-contracts'
import type { RuntimeApplicationOperation } from '../di/RuntimeApplicationDependencies'

type CoreExecutionOperation = Extract<RuntimeApplicationOperation, { kind: 'core-execution' }>
type CapabilityBindingResult = 'accepted' | 'rejected' | 'unavailable'

export function validateCapabilityBinding(
  operation: CoreExecutionOperation,
  resolutions: readonly CapabilityResolution[] | undefined,
): CapabilityBindingResult {
  const capability = operation.request.payload.capacidad
  if (
    typeof capability !== 'string'
    || capability.trim().length === 0
    || !Array.isArray(resolutions)
    || resolutions.length === 0
    || resolutions.some((resolution) =>
      resolution === null
      || typeof resolution !== 'object'
      || typeof resolution.capabilityId !== 'string'
      || resolution.capabilityId.trim().length === 0
      || resolution.enabled !== true
    )
  ) {
    return 'unavailable'
  }

  return resolutions.some((resolution) => resolution.capabilityId === capability)
    ? 'accepted'
    : 'rejected'
}
