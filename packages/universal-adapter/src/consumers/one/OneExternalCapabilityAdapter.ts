/**
 * @fileoverview One External Capability Adapter (BLOQUE 106-110).
 * Neutral adapter. No business logic. No execution.
 */

export class OneExternalCapabilityAdapter {
  private supportedCapabilities = new Set<string>([
    "one.community.read",
    "one.community.publish",
    "one.content.share",
    "one.profile.manage",
  ]);

  validateCapability(capabilityReference: string): boolean {
    return this.supportedCapabilities.has(capabilityReference);
  }

  mapCapabilityReference(capabilityReference: string): string {
    return `cap:${capabilityReference}`;
  }

  capabilityHandshake(capabilityReference: string, contractVersion: string): "CAPABILITY_AVAILABLE" | "CAPABILITY_UNKNOWN" | "CAPABILITY_REJECTED" | "CAPABILITY_DISABLED" | "UNAVAILABLE" | "FAIL_CLOSED" {
    if (contractVersion !== "1.0.0") return "CAPABILITY_REJECTED";
    if (!this.supportedCapabilities.has(capabilityReference)) return "CAPABILITY_UNKNOWN";
    return "CAPABILITY_AVAILABLE";
  }

  capabilityHealth(): boolean {
    return true;
  }
}