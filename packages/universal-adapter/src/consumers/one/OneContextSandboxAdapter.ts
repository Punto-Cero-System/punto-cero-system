/**
 * @fileoverview One Context Sandbox Adapter (BLOQUE 81-85).
 * Neutral sandbox adapter. No business logic. No DB access.
 */

export type OneContextSandboxStatus = "compatible" | "incompatible" | "unknown" | "denied";

export interface OneContextSandboxAdapter {
  receiveContext(params: {
    identityReference: string;
    organization: string;
    workspace: string;
    tenant: string;
    license: string;
    environment: string;
  }): OneContextSandboxStatus;
}

export class DefaultOneContextSandboxAdapter implements OneContextSandboxAdapter {
  receiveContext(params: {
    identityReference: string;
    organization: string;
    workspace: string;
    tenant: string;
    license: string;
    environment: string;
  }): OneContextSandboxStatus {
    if (!params.identityReference || params.identityReference.trim() === "") return "unknown";
    if (!params.organization || !params.workspace || !params.tenant || !params.license || !params.environment) {
      return "incompatible";
    }
    return "compatible";
  }
}