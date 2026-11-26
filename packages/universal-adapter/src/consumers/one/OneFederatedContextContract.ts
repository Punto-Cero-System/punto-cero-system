/**
 * @fileoverview One Federated Context Contract (BLOQUE 66-70).
 * Neutral sandbox context federation. No private Core data.
 */

export interface OneFederatedContextRequest {
  consumerId: string;
  contextReference: string;
  workspace: string;
  tenant: string;
  organization: string;
  contractVersion: string;
}

export interface OneFederatedContextResponse {
  accepted: boolean;
  contextReference: string;
  contextStatus: "ACTIVE" | "DENIED" | "INVALID" | "UNKNOWN";
  capabilities: string[];
}

export function createOneFederatedContextRequest(params: {
  consumerId?: string;
  contextReference: string;
  workspace?: string;
  tenant?: string;
  organization?: string;
  contractVersion?: string;
}): OneFederatedContextRequest {
  if (!params.contextReference || params.contextReference.trim() === "") {
    throw new Error("contextReference is required");
  }
  return {
    consumerId: params.consumerId ?? "punto-cero-one",
    contextReference: params.contextReference,
    workspace: params.workspace ?? "",
    tenant: params.tenant ?? "",
    organization: params.organization ?? "",
    contractVersion: params.contractVersion ?? "1.0.0",
  };
}