/**
 * @fileoverview External Identity Mapping (BLOQUE 32-35).
 * Neutral mapping between System identity and One identity. Fail-closed.
 */

export interface ExternalIdentityMapping {
  system_reference: string;
  external_reference: string;
  state: "pending" | "mapped" | "federated" | "rejected" | "revoked";
  validated_at: string;
}

export function createExternalIdentityMapping(params: {
  system_reference: string;
  external_reference: string;
  state?: "pending" | "mapped" | "federated" | "rejected" | "revoked";
}): ExternalIdentityMapping {
  if (!params.system_reference || params.system_reference.trim() === "") {
    throw new Error("system_reference is required");
  }
  if (!params.external_reference || params.external_reference.trim() === "") {
    throw new Error("external_reference is required");
  }

  return {
    system_reference: params.system_reference,
    external_reference: params.external_reference,
    state: params.state ?? "pending",
    validated_at: new Date().toISOString(),
  };
}