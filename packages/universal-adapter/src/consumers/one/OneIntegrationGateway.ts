/**
 * @fileoverview One Integration Gateway (BLOQUE 21).
 * Neutral preparation layer: handshake, contract version, compatibility, capability negotiation.
 * No users, no DB, no One business logic.
 */

export type OneIntegrationGatewayStatus =
  | "UNKNOWN"
  | "REGISTERED"
  | "COMPATIBLE"
  | "READY"
  | "DENIED";

export interface OneIntegrationGatewayHandshake {
  consumer_id: "punto-cero-one";
  contract_version: string;
  capabilities: string[];
  status: OneIntegrationGatewayStatus;
}

export interface OneIntegrationGateway {
  handshake(contractVersion: string, capabilities: string[]): OneIntegrationGatewayHandshake;
  compatibilityStatus(contractVersion: string): OneIntegrationGatewayStatus;
  negotiateCapabilities(requested: string[], supported: string[]): string[];
}

export class DefaultOneIntegrationGateway implements OneIntegrationGateway {
  private registeredConsumers = new Set<string>(["punto-cero-one"]);
  private supportedContractVersion = "1.0.0";

  handshake(contractVersion: string, capabilities: string[]): OneIntegrationGatewayHandshake {
    if (contractVersion !== this.supportedContractVersion) {
      return {
        consumer_id: "punto-cero-one",
        contract_version: contractVersion,
        capabilities: [],
        status: "DENIED",
      };
    }

    if (!this.registeredConsumers.has("punto-cero-one")) {
      return {
        consumer_id: "punto-cero-one",
        contract_version: contractVersion,
        capabilities: [],
        status: "UNKNOWN",
      };
    }

    return {
      consumer_id: "punto-cero-one",
      contract_version: contractVersion,
      capabilities,
      status: "REGISTERED",
    };
  }

  compatibilityStatus(contractVersion: string): OneIntegrationGatewayStatus {
    if (contractVersion !== this.supportedContractVersion) return "DENIED";
    return "COMPATIBLE";
  }

  negotiateCapabilities(requested: string[], supported: string[]): string[] {
    const supportedSet = new Set(supported);
    return requested.filter((cap) => supportedSet.has(cap));
  }
}