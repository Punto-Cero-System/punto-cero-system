/**
 * @fileoverview Consumer Identity Resolver (BLOQUE 36-40).
 * Neutral service. No vertical knowledge.
 */

import { DefaultConsumerRegistry } from "punto-cero-consumer-registry";

export interface ResolvedConsumerAccess {
  granted: boolean;
  access_state: "requested" | "validated" | "granted" | "denied" | "revoked";
  reason: string;
}

export class ConsumerIdentityResolver {
  constructor(private registry?: DefaultConsumerRegistry) {}

  async resolve(params: {
    system_identity_reference: string;
    consumer_id: string;
    context_reference?: string;
  }): Promise<ResolvedConsumerAccess> {
    if (!params.system_identity_reference || params.system_identity_reference.trim() === "") {
      return { granted: false, access_state: "denied", reason: "Missing identity reference" };
    }

    if (this.registry) {
      const consumer = await this.registry.getConsumer(params.consumer_id);
      if (!consumer) {
        return { granted: false, access_state: "denied", reason: "Consumer not registered" };
      }
    }

    if (!params.context_reference || params.context_reference.trim() === "") {
      return { granted: false, access_state: "denied", reason: "FAIL CLOSED" };
    }

    return { granted: true, access_state: "granted", reason: "Consumer access granted" };
  }
}