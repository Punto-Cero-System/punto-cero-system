/**
 * @fileoverview One Federated Identity Contract (BLOQUE 61-65).
 * Neutral sandbox identity federation. No passwords/tokens/private data.
 */

export interface OneFederatedIdentityRequest {
  identityReference: string;
  consumerId: string;
  contractVersion: string;
  timestamp: string;
}

export interface OneFederatedIdentityResponse {
  accepted: boolean;
  identityReference: string;
  status: "ACTIVE" | "DENIED" | "UNKNOWN" | "REJECTED";
  contextReference: string;
}

export function createOneFederatedIdentityRequest(params: {
  identityReference: string;
  consumerId?: string;
  contractVersion?: string;
}): OneFederatedIdentityRequest {
  if (!params.identityReference || params.identityReference.trim() === "") {
    throw new Error("identityReference is required");
  }
  return {
    identityReference: params.identityReference,
    consumerId: params.consumerId ?? "punto-cero-one",
    contractVersion: params.contractVersion ?? "1.0.0",
    timestamp: new Date().toISOString(),
  };
}