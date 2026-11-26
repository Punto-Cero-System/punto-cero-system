/**
 * @fileoverview Unified integration profile for Punto Cero One (BLOQUE 17).
 * Neutral consolidation model. No business logic.
 */

export type ConsumerIntegrationStatus =
  | "REGISTERED"
  | "IDENTITY_VALIDATED"
  | "CONTEXT_VALIDATED"
  | "CAPABILITY_VALIDATED"
  | "RUNTIME_CONNECTED"
  | "READY"
  | "DENIED";

export interface OneIntegrationProfile {
  consumer_id: "punto-cero-one";
  consumer_type: "one";
  identity: string;
  context: unknown;
  capabilities: string[];
  runtime: string;
  authorization: string;
  status: ConsumerIntegrationStatus;
}

export interface IntegrationStatusFlags {
  registered: boolean;
  identityValidated: boolean;
  contextValidated: boolean;
  capabilityValidated: boolean;
  runtimeConnected: boolean;
}

export function computeConsumerIntegrationStatus(flags: IntegrationStatusFlags): ConsumerIntegrationStatus {
  if (!flags.registered) return "DENIED";
  if (!flags.identityValidated) return "REGISTERED";
  if (!flags.contextValidated) return "IDENTITY_VALIDATED";
  if (!flags.capabilityValidated) return "CONTEXT_VALIDATED";
  if (!flags.runtimeConnected) return "CAPABILITY_VALIDATED";
  return "READY";
}

export function createOneIntegrationProfile(params: {
  context?: unknown;
  capabilities?: string[];
  registered?: boolean;
  identityValidated?: boolean;
  contextValidated?: boolean;
  capabilityValidated?: boolean;
  runtimeConnected?: boolean;
}): OneIntegrationProfile {
  const flags: IntegrationStatusFlags = {
    registered: params.registered ?? true,
    identityValidated: params.identityValidated ?? false,
    contextValidated: params.contextValidated ?? false,
    capabilityValidated: params.capabilityValidated ?? false,
    runtimeConnected: params.runtimeConnected ?? false,
  };

  return {
    consumer_id: "punto-cero-one",
    consumer_type: "one",
    identity: "System managed",
    context: params.context ?? null,
    capabilities: params.capabilities ?? [],
    runtime: "Runtime Bridge",
    authorization: "System Runtime",
    status: computeConsumerIntegrationStatus(flags),
  };
}