/**
 * @fileoverview One External Identity Federation Contract (BLOQUE 96-100).
 * Neutral contract. No business logic.
 */

export type OneExternalIdentityStatus =
  | "IDENTITY_MATCHED"
  | "IDENTITY_UNKNOWN"
  | "IDENTITY_REJECTED"
  | "UNAVAILABLE"
  | "FAIL_CLOSED";

export interface OneExternalIdentityFederationRequest {
  contractVersion: string;
  identityReference: string;
  consumerId: string;
  connectorReference: string;
  timestamp: string;
}

export interface OneExternalIdentityFederationResponse {
  status: OneExternalIdentityStatus;
  systemIdentityReference: string;
  externalMappingReference: string;
  timestamp: string;
}

export function createOneExternalIdentityFederationRequest(params: {
  identityReference: string;
  consumerId?: string;
  connectorReference?: string;
  contractVersion?: string;
}): OneExternalIdentityFederationRequest {
  if (!params.identityReference || params.identityReference.trim() === "") {
    throw new Error("identityReference is required");
  }
  return {
    contractVersion: params.contractVersion ?? "1.0.0",
    identityReference: params.identityReference,
    consumerId: params.consumerId ?? "punto-cero-one",
    connectorReference: params.connectorReference ?? "one-connector",
    timestamp: new Date().toISOString(),
  };
}