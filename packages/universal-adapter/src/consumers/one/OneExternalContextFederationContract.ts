/**
 * @fileoverview One External Context Federation Contract (BLOQUE 101-105).
 * Neutral contract. No business logic.
 */

export type OneExternalContextStatus =
  | "CONTEXT_MATCHED"
  | "CONTEXT_UNKNOWN"
  | "CONTEXT_REJECTED"
  | "INCOMPATIBLE"
  | "UNAVAILABLE"
  | "FAIL_CLOSED";

export interface OneExternalContextFederationRequest {
  contractVersion: string;
  consumerId: string;
  identityReference: string;
  organizationReference: string;
  workspaceReference: string;
  tenantReference: string;
  environment: string;
  timestamp: string;
}

export interface OneExternalContextFederationResponse {
  status: OneExternalContextStatus;
  contextReference: string;
  compatibility: boolean;
  timestamp: string;
}

export function createOneExternalContextFederationRequest(params: {
  consumerId?: string;
  identityReference: string;
  organizationReference?: string;
  workspaceReference?: string;
  tenantReference?: string;
  environment?: string;
  contractVersion?: string;
}): OneExternalContextFederationRequest {
  if (!params.identityReference || params.identityReference.trim() === "") {
    throw new Error("identityReference is required");
  }
  return {
    contractVersion: params.contractVersion ?? "1.0.0",
    consumerId: params.consumerId ?? "punto-cero-one",
    identityReference: params.identityReference,
    organizationReference: params.organizationReference ?? "",
    workspaceReference: params.workspaceReference ?? "",
    tenantReference: params.tenantReference ?? "",
    environment: params.environment ?? "",
    timestamp: new Date().toISOString(),
  };
}