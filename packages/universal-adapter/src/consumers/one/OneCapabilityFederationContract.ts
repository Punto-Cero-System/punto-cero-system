/**
 * @fileoverview One Capability Federation Contract (BLOQUE 66-70).
 * Neutral sandbox capability federation. No business logic.
 */

export interface OneCapabilityFederationRequest {
  consumerId: string;
  capabilityReference: string;
  contextReference: string;
  contractVersion: string;
}

export interface OneCapabilityFederationResponse {
  allowed: boolean;
  capabilityReference: string;
  status: "ACTIVE" | "DENIED" | "INVALID" | "UNKNOWN";
}

export function createOneCapabilityFederationRequest(params: {
  consumerId?: string;
  capabilityReference: string;
  contextReference: string;
  contractVersion?: string;
}): OneCapabilityFederationRequest {
  if (!params.capabilityReference || params.capabilityReference.trim() === "") {
    throw new Error("capabilityReference is required");
  }
  if (!params.contextReference || params.contextReference.trim() === "") {
    throw new Error("contextReference is required");
  }
  return {
    consumerId: params.consumerId ?? "punto-cero-one",
    capabilityReference: params.capabilityReference,
    contextReference: params.contextReference,
    contractVersion: params.contractVersion ?? "1.0.0",
  };
}