/**
 * @fileoverview Consumer Identity Access Contract (BLOQUE 36-40).
 * Neutral universal contract. No vertical logic.
 */

export type ConsumerAccessState =
  | "requested"
  | "validated"
  | "granted"
  | "denied"
  | "revoked";

export interface ConsumerIdentityAccessContract {
  system_identity_reference: string;
  consumer_id: string;
  consumer_identity_reference: string;
  context_reference: string;
  authorization_reference: string;
  contract_version: string;
  access_state: ConsumerAccessState;
}

export function createConsumerIdentityAccessContract(params: {
  system_identity_reference: string;
  consumer_id: string;
  consumer_identity_reference?: string;
  context_reference?: string;
  authorization_reference?: string;
  contract_version?: string;
  access_state?: ConsumerAccessState;
}): ConsumerIdentityAccessContract {
  if (!params.system_identity_reference || params.system_identity_reference.trim() === "") {
    throw new Error("system_identity_reference is required");
  }
  if (!params.consumer_id || params.consumer_id.trim() === "") {
    throw new Error("consumer_id is required");
  }

  return {
    system_identity_reference: params.system_identity_reference,
    consumer_id: params.consumer_id,
    consumer_identity_reference: params.consumer_identity_reference ?? "",
    context_reference: params.context_reference ?? "",
    authorization_reference: params.authorization_reference ?? "",
    contract_version: params.contract_version ?? "1.0.0",
    access_state: params.access_state ?? "requested",
  };
}