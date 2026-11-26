/**
 * @fileoverview Consumer Access Flow Contract (BLOQUE 41-45).
 * Neutral contract. No vertical logic.
 */

export type ConsumerAccessFlowState =
  | "initiated"
  | "validating_identity"
  | "validating_context"
  | "validating_authorization"
  | "granted"
  | "denied"
  | "revoked";

export interface ConsumerAccessFlowContract {
  identity_reference: string;
  consumer_id: string;
  context_reference: string;
  authorization_reference: string;
  access_request_reference: string;
  access_state: ConsumerAccessFlowState;
  contract_version: string;
}

export function createConsumerAccessFlowContract(params: {
  identity_reference: string;
  consumer_id: string;
  context_reference?: string;
  authorization_reference?: string;
  access_request_reference?: string;
  access_state?: ConsumerAccessFlowState;
  contract_version?: string;
}): ConsumerAccessFlowContract {
  if (!params.identity_reference || params.identity_reference.trim() === "") {
    throw new Error("identity_reference is required");
  }
  if (!params.consumer_id || params.consumer_id.trim() === "") {
    throw new Error("consumer_id is required");
  }

  return {
    identity_reference: params.identity_reference,
    consumer_id: params.consumer_id,
    context_reference: params.context_reference ?? "",
    authorization_reference: params.authorization_reference ?? "",
    access_request_reference: params.access_request_reference ?? "",
    access_state: params.access_state ?? "initiated",
    contract_version: params.contract_version ?? "1.0.0",
  };
}