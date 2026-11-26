/**
 * @fileoverview One Federated Context Sandbox Contract (BLOQUE 81-85).
 * Neutral contract. No business logic.
 */

export interface OneFederatedContextSandboxContract {
  contract_version: string;
  context_reference: string;
  organization_reference: string;
  workspace_reference: string;
  tenant_reference: string;
  environment: string;
  status: "ACTIVE" | "DENIED" | "INVALID" | "UNKNOWN";
}

export function createOneFederatedContextSandboxContract(params: {
  contract_version?: string;
  context_reference: string;
  organization_reference?: string;
  workspace_reference?: string;
  tenant_reference?: string;
  environment?: string;
  status?: "ACTIVE" | "DENIED" | "INVALID" | "UNKNOWN";
}): OneFederatedContextSandboxContract {
  if (!params.context_reference || params.context_reference.trim() === "") {
    throw new Error("context_reference is required");
  }
  return {
    contract_version: params.contract_version ?? "1.0.0",
    context_reference: params.context_reference,
    organization_reference: params.organization_reference ?? "",
    workspace_reference: params.workspace_reference ?? "",
    tenant_reference: params.tenant_reference ?? "",
    environment: params.environment ?? "",
    status: params.status ?? "ACTIVE",
  };
}