/**
 * @fileoverview External consumer contract boundary for Punto Cero One (BLOQUE 18).
 * Neutral, versioned contract. No business logic. No connection implementation.
 */

export interface OneExternalConsumerContract {
  contract_version: string;
  consumer_id: "punto-cero-one";
  consumer_type: "one";
  identity_context: unknown; // IdentityUniversal / ContextIdentity reference
  universal_context: unknown; // UniversalContext / OneContext
  workspace: string;
  capabilities: string[];
  authorization: "System Runtime" | string;
  runtime_execution_reference: string;
}

export function createOneExternalConsumerContract(params: {
  contract_version?: string;
  identity_context?: unknown;
  universal_context?: unknown;
  workspace?: string;
  capabilities?: string[];
  authorization?: string;
  runtime_execution_reference?: string;
}): OneExternalConsumerContract {
  return {
    contract_version: params.contract_version ?? "1.0.0",
    consumer_id: "punto-cero-one",
    consumer_type: "one",
    identity_context: params.identity_context ?? null,
    universal_context: params.universal_context ?? null,
    workspace: params.workspace ?? "",
    capabilities: params.capabilities ?? [],
    authorization: params.authorization ?? "System Runtime",
    runtime_execution_reference: params.runtime_execution_reference ?? "",
  };
}