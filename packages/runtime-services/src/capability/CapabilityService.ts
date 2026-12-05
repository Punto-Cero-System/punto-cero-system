import type { CapabilityResolution } from 'punto-cero-runtime-contracts'

export interface CapabilityProvider {
  resolveCapability(capabilityId: string): Promise<CapabilityResolution>
  listCapabilities(): Promise<CapabilityResolution[]>
}

export class CapabilityService {
  constructor(private readonly provider: CapabilityProvider) {}

  resolveCapability(capabilityId: string): Promise<CapabilityResolution> {
    return this.provider.resolveCapability(capabilityId)
  }

  listCapabilities(): Promise<CapabilityResolution[]> {
    return this.provider.listCapabilities()
  }
}
