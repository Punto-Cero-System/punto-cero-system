export type CapabilityCatalogResolution =
  | { resolved: true; capabilityId: string; registered: true }
  | { resolved: true; capabilityId: string; registered: false }
  | { resolved: false; capabilityId: string; reason: 'authority-unavailable' }
