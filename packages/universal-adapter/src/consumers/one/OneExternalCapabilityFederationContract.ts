/**
 * @fileoverview One External Capability Federation Contract (BLOQUE 106-110).
 * Neutral contract. No business logic.
 */

export type OneExternalCapabilityStatus =
  | "CAPABILITY_AVAILABLE"
  | "CAPABILITY_UNKNOWN"
  | "CAPABILITY_REJECTED"
  | "CAPABILITY_DISABLED"
  | "UNAVAILABLE"
  | "FAIL_CLOSED";

export interface OneExternalCapabilityFederationRequest {
  contractVersion: string;
  consumerId: string;
  capabilityReference: string;
  identityReference: string;
  contextReference: string;
  timestamp: string;
}

export interface OneExternalCapabilityFederationResponse {
  status: OneExternalCapabilityStatus;
  capabilityReference: string;
  availability: boolean;
  authorizationState: "ALLOW" | "DENY" | "UNKNOWN";
  timestamp: string;
}

export function createOneExternalCapabilityFederationRequest(params: {
  consumerId?: string;
  capabilityReference: string;
  identityReference: string;
  contextReference: string;
  contractVersion?: string;
}): OneExternalCapabilityFederationRequest {
  if (!params.capabilityReference || params.capabilityReference.trim() === "") {
    throw new Error("capabilityReference is required");
  }
  if (!params.identityReference || params.identityReference.trim() === "") {
    throw new Error("identityReference is required");
  }
  if (!params.contextReference || params.contextReference.trim() === "") {
    throw new Error("contextReference is required");
  }
  return {
    contractVersion: params.contractVersion ?? "1.0.0",
    consumerId: params.consumerId ?? "punto-cero-one",
    capabilityReference: params.capabilityReference,
    identityReference: params.identityReference,
    contextReference: params.contextReference,
    timestamp: new Date().toISOString(),
  };
}