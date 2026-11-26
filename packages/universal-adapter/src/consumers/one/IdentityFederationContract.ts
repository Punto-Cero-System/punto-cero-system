/**
 * @fileoverview Identity Federation Contract (BLOQUE 32-35).
 * Neutral contract for future identity federation. No business logic.
 */

export type FederationState =
  | "pending"
  | "mapped"
  | "federated"
  | "rejected"
  | "revoked";

export interface IdentityFederationContract {
  system_identity_reference: string;
  consumer_identity_reference: string;
  consumer_id: "punto-cero-one";
  contract_version: string;
  identity_status: "active" | "inactive" | "unknown";
  federation_state: FederationState;
}

export function createIdentityFederationContract(params: {
  system_identity_reference: string;
  consumer_identity_reference?: string;
  contract_version?: string;
  identity_status?: "active" | "inactive" | "unknown";
  federation_state?: FederationState;
}): IdentityFederationContract {
  if (!params.system_identity_reference || params.system_identity_reference.trim() === "") {
    throw new Error("system_identity_reference is required");
  }

  return {
    system_identity_reference: params.system_identity_reference,
    consumer_identity_reference: params.consumer_identity_reference ?? "",
    consumer_id: "punto-cero-one",
    contract_version: params.contract_version ?? "1.0.0",
    identity_status: params.identity_status ?? "unknown",
    federation_state: params.federation_state ?? "pending",
  };
}