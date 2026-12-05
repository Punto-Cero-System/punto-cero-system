import type { CapabilityCatalogResolution } from 'punto-cero-runtime-contracts'

export interface CapabilityCatalogService {
  resolveCapability(capabilityId: string): Promise<CapabilityCatalogResolution>
}
