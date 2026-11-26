/**
 * @fileoverview Consumer Access Orchestrator (BLOQUE 41-45).
 * Neutral orchestrator. No vertical knowledge.
 */

import { ConsumerIdentityResolver } from "./ConsumerIdentityResolver";

export interface AccessOrchestrationResult {
  access_state: "granted" | "denied" | "revoked" | "initiated";
  reason: string;
}

export class ConsumerAccessOrchestrator {
  constructor(private resolver?: ConsumerIdentityResolver) {}

  async orchestrate(params: {
    identity_reference: string;
    consumer_id: string;
    context_reference: string;
    authorization_reference?: string;
  }): Promise<AccessOrchestrationResult> {
    if (!params.identity_reference || params.identity_reference.trim() === "") {
      return { access_state: "denied", reason: "Invalid identity" };
    }

    if (this.resolver) {
      const resolved = await this.resolver.resolve({
        system_identity_reference: params.identity_reference,
        consumer_id: params.consumer_id,
        context_reference: params.context_reference,
      });
      if (!resolved.granted) {
        return { access_state: "denied", reason: resolved.reason };
      }
    }

    if (!params.context_reference || params.context_reference.trim() === "") {
      return { access_state: "denied", reason: "Invalid context" };
    }

    if (!params.authorization_reference || params.authorization_reference.trim() === "") {
      return { access_state: "denied", reason: "Missing authorization" };
    }

    return { access_state: "granted", reason: "Access granted" };
  }
}