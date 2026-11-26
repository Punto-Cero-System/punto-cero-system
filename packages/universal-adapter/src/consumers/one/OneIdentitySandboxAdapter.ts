/**
 * @fileoverview One Identity Sandbox Adapter (BLOQUE 76-80).
 * Neutral sandbox layer for identity compatibility. No users/login/DB.
 */

export type OneIdentitySandboxStatus = "compatible" | "incompatible" | "unknown" | "denied";

export interface OneIdentitySandboxAdapter {
  receiveIdentityReference(identityReference: string): OneIdentitySandboxStatus;
}

export class DefaultOneIdentitySandboxAdapter implements OneIdentitySandboxAdapter {
  receiveIdentityReference(identityReference: string): OneIdentitySandboxStatus {
    if (!identityReference || identityReference.trim() === "") return "unknown";
    // Neutral compatibility heuristic: references must be non-empty strings.
    return "compatible";
  }
}