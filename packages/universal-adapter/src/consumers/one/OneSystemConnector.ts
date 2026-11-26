/**
 * @fileoverview One System Connector (BLOQUE 23).
 * Neutral connector: handshake, contract validation, compatibility, request/response transformation.
 * No business logic. No external connection.
 */

import { RuntimeRequest, RuntimeResponse } from "punto-cero-runtime-contracts";
import { OneExternalConsumerContract, createOneExternalConsumerContract } from "./OneExternalConsumerContract";

export type OneSystemConnectorStatus =
  | "UNKNOWN"
  | "REGISTERED"
  | "COMPATIBLE"
  | "READY"
  | "DENIED";

export type ConnectionState =
  | "registered"
  | "initializing"
  | "connected"
  | "degraded"
  | "disconnected"
  | "rejected";

export interface OneSystemConnector {
  handshake(contractVersion: string): OneSystemConnectorStatus;
  validateContract(contract: OneExternalConsumerContract): boolean;
  transformRequest(contract: OneExternalConsumerContract): RuntimeRequest;
  transformResponse(runtime: RuntimeResponse, contract: OneExternalConsumerContract): OneExternalConsumerContract;
  connect(): ConnectionState;
  disconnect(): ConnectionState;
  health(): boolean;
  version(): string;
  sandboxConnect(): "CONNECTED" | "REJECTED" | "UNAVAILABLE" | "DENIED";
  sandboxHealth(): boolean;
  sandboxVersion(): string;
  getConnectionState(): ConnectionState;
  identityHandshake(systemIdentityReference: string, consumerIdentityReference: string): "MAPPED" | "DENY" | "REJECTED" | "FAIL_CLOSED";
  validateIdentityMapping(mapping: { system_reference: string; external_reference: string }): boolean;
  federationStatus(): "pending" | "mapped" | "federated" | "rejected" | "revoked";
  requestIdentityAccess(systemIdentityReference: string, consumerId: string, contextReference: string): "GRANTED" | "DENIED" | "FAIL_CLOSED" | "REVOKED";
  validateConsumerAccess(consumerId: string, contextReference: string): boolean;
  revokeConsumerAccess(consumerId: string): void;
  requestAccessFlow(identityReference: string, consumerId: string, contextReference: string): "GRANTED" | "DENIED" | "FAIL_CLOSED" | "REVOKED";
  receiveAccessDecision(decision: "GRANTED" | "DENIED" | "FAIL_CLOSED" | "REVOKED"): void;
  accessStatus(): "GRANTED" | "DENIED" | "FAIL_CLOSED" | "REVOKED" | "UNKNOWN";
  identitySandboxHandshake(identityReference: string, consumerId: string, contractVersion: string): "ACTIVE" | "DENIED" | "UNKNOWN" | "REJECTED";
  validateFederatedIdentity(identityReference: string): boolean;
  identityFederationHealth(): boolean;
  contextSandboxHandshake(contextReference: string, contractVersion: string): "ACTIVE" | "DENIED" | "INVALID" | "UNKNOWN";
  validateFederatedContext(contextReference: string): boolean;
  requestCapabilityAccess(capabilityReference: string, contextReference: string): "ACTIVE" | "DENIED" | "INVALID" | "UNKNOWN";
  capabilityFederationHealth(): boolean;
  externalConnect(): "CONNECTED" | "DISCONNECTED" | "REJECTED" | "UNKNOWN" | "FAIL_CLOSED";
  externalHealth(): boolean;
  externalVersion(): string;
  externalHandshake(contractVersion: string): "CONNECTED" | "DISCONNECTED" | "REJECTED" | "UNKNOWN" | "FAIL_CLOSED";
  externalClientConnect(): "CONNECTED" | "DISCONNECTED" | "REJECTED" | "UNKNOWN" | "FAIL_CLOSED";
  externalClientHealth(): boolean;
  externalClientVersion(): string;
  externalClientHandshake(contractVersion: string): "CONNECTED" | "DISCONNECTED" | "REJECTED" | "UNKNOWN" | "FAIL_CLOSED";
  externalIdentityHandshake(identityReference: string, contractVersion: string): "IDENTITY_MATCHED" | "IDENTITY_UNKNOWN" | "IDENTITY_REJECTED" | "UNAVAILABLE" | "FAIL_CLOSED";
  externalIdentityHealth(): boolean;
  externalIdentityMapping(identityReference: string): string;
  externalIdentityStatus(): "IDENTITY_MATCHED" | "IDENTITY_UNKNOWN" | "IDENTITY_REJECTED" | "UNAVAILABLE" | "FAIL_CLOSED" | "UNKNOWN";
  integrationMode: "sandbox" | "external" | "production";
  readinessStatus: "not_ready" | "ready" | "blocked";
  getIntegrationReadiness(): "not_ready" | "ready" | "blocked";
  validateExternalBoundary(): boolean;
  getAuthorityMap(): { identity: string; context: string; capability: string; businessData: string };
  externalContextHealth(): boolean;
  externalContextCompatibility(contextReference: string): boolean;
  externalCapabilityHandshake(capabilityReference: string, contractVersion: string): "CAPABILITY_AVAILABLE" | "CAPABILITY_UNKNOWN" | "CAPABILITY_REJECTED" | "CAPABILITY_DISABLED" | "UNAVAILABLE" | "FAIL_CLOSED";
  externalCapabilityHealth(): boolean;
  externalCapabilityMapping(capabilityReference: string): string;
  externalCapabilityStatus(): "CAPABILITY_AVAILABLE" | "CAPABILITY_UNKNOWN" | "CAPABILITY_REJECTED" | "CAPABILITY_DISABLED" | "UNAVAILABLE" | "FAIL_CLOSED" | "UNKNOWN";
  externalContextMapping(contextReference: string): string;
  externalContextStatus(): "CONTEXT_MATCHED" | "CONTEXT_UNKNOWN" | "CONTEXT_REJECTED" | "INCOMPATIBLE" | "UNAVAILABLE" | "FAIL_CLOSED" | "UNKNOWN";
}

export class DefaultOneSystemConnector implements OneSystemConnector {
  private supportedVersion = "1.0.0";
  private state: ConnectionState = "registered";
  private federation: "pending" | "mapped" | "federated" | "rejected" | "revoked" = "pending";
  private revokedConsumers = new Set<string>();
  private lastAccessStatus: "GRANTED" | "DENIED" | "FAIL_CLOSED" | "REVOKED" | "UNKNOWN" = "UNKNOWN";
  private sandboxConnected = false;
  integrationMode: "sandbox" | "external" | "production" = "sandbox";
  readinessStatus: "not_ready" | "ready" | "blocked" = "not_ready";

  handshake(contractVersion: string): OneSystemConnectorStatus {
    if (contractVersion !== this.supportedVersion) return "DENIED";
    return "COMPATIBLE";
  }

  validateContract(contract: OneExternalConsumerContract): boolean {
    if (!contract) return false;
    if (contract.contract_version !== this.supportedVersion) return false;
    if (contract.consumer_id !== "punto-cero-one") return false;
    if (contract.consumer_type !== "one") return false;
    return true;
  }

  transformRequest(contract: OneExternalConsumerContract): RuntimeRequest {
    return {
      contract_version: contract.contract_version,
      request_id: contract.runtime_execution_reference || "one-request",
      consumer_id: contract.consumer_id,
      consumer_type: "one",
      identity_reference: String(contract.identity_context ?? ""),
      capability_reference: contract.capabilities[0] ?? "",
      action: contract.capabilities[0] ?? "",
      payload: {
        context: contract.universal_context,
        workspace: contract.workspace,
        authorization: contract.authorization,
      },
      timestamp: new Date().toISOString(),
    };
  }

  transformResponse(runtime: RuntimeResponse, contract: OneExternalConsumerContract): OneExternalConsumerContract {
    return createOneExternalConsumerContract({
      contract_version: contract.contract_version,
      identity_context: runtime.identity ?? contract.identity_context,
      universal_context: runtime.context ?? contract.universal_context,
      workspace: contract.workspace,
      capabilities: contract.capabilities,
      authorization: runtime.authorization?.decision ?? contract.authorization,
      runtime_execution_reference: runtime.execution_id ?? contract.runtime_execution_reference,
    });
  }
  connect(): ConnectionState {
    this.state = "initializing";
    this.state = "connected";
    return this.state;
  }

  disconnect(): ConnectionState {
    this.state = "disconnected";
    return this.state;
  }

  health(): boolean {
    return this.state === "connected" || this.state === "registered";
  }

  version(): string {
    return this.supportedVersion;
  }

  getConnectionState(): ConnectionState {
    return this.state;
  }

  identityHandshake(systemIdentityReference: string, consumerIdentityReference: string): "MAPPED" | "DENY" | "REJECTED" | "FAIL_CLOSED" {
    if (!systemIdentityReference || systemIdentityReference.trim() === "") return "FAIL_CLOSED";
    if (!consumerIdentityReference || consumerIdentityReference.trim() === "") return "DENY";
    this.federation = "mapped";
    return "MAPPED";
  }

  validateIdentityMapping(mapping: { system_reference: string; external_reference: string }): boolean {
    return !!mapping && !!mapping.system_reference && !!mapping.external_reference;
  }

  federationStatus(): "pending" | "mapped" | "federated" | "rejected" | "revoked" {
    return this.federation;
  }

  requestIdentityAccess(systemIdentityReference: string, consumerId: string, contextReference: string): "GRANTED" | "DENIED" | "FAIL_CLOSED" | "REVOKED" {
    if (this.revokedConsumers.has(consumerId)) return "REVOKED";
    if (!systemIdentityReference || systemIdentityReference.trim() === "") return "FAIL_CLOSED";
    if (consumerId !== "punto-cero-one") return "DENIED";
    if (!contextReference || contextReference.trim() === "") return "DENIED";
    return "GRANTED";
  }

  validateConsumerAccess(consumerId: string, contextReference: string): boolean {
    if (this.revokedConsumers.has(consumerId)) return false;
    return consumerId === "punto-cero-one" && !!contextReference && contextReference.trim() !== "";
  }

  revokeConsumerAccess(consumerId: string): void {
    this.revokedConsumers.add(consumerId);
  }
  requestAccessFlow(identityReference: string, consumerId: string, contextReference: string): "GRANTED" | "DENIED" | "FAIL_CLOSED" | "REVOKED" {
    if (this.revokedConsumers.has(consumerId)) {
      this.lastAccessStatus = "REVOKED";
      return "REVOKED";
    }
    if (!identityReference || identityReference.trim() === "") {
      this.lastAccessStatus = "FAIL_CLOSED";
      return "FAIL_CLOSED";
    }
    if (consumerId !== "punto-cero-one") {
      this.lastAccessStatus = "DENIED";
      return "DENIED";
    }
    if (!contextReference || contextReference.trim() === "") {
      this.lastAccessStatus = "DENIED";
      return "DENIED";
    }
    this.lastAccessStatus = "GRANTED";
    return "GRANTED";
  }

  receiveAccessDecision(decision: "GRANTED" | "DENIED" | "FAIL_CLOSED" | "REVOKED"): void {
    this.lastAccessStatus = decision;
  }

  accessStatus(): "GRANTED" | "DENIED" | "FAIL_CLOSED" | "REVOKED" | "UNKNOWN" {
    return this.lastAccessStatus;
  }
  sandboxConnect(): "CONNECTED" | "REJECTED" | "UNAVAILABLE" | "DENIED" {
    // Neutral sandbox: no external HTTP. Simulated controlled connection.
    this.sandboxConnected = true;
    return "CONNECTED";
  }

  sandboxHealth(): boolean {
    return this.sandboxConnected;
  }

  sandboxVersion(): string {
    return this.version();
  }
  identitySandboxHandshake(identityReference: string, consumerId: string, contractVersion: string): "ACTIVE" | "DENIED" | "UNKNOWN" | "REJECTED" {
    if (contractVersion !== this.version()) return "REJECTED";
    if (consumerId !== "punto-cero-one") return "DENIED";
    if (!identityReference || identityReference.trim() === "") return "UNKNOWN";
    return "ACTIVE";
  }

  validateFederatedIdentity(identityReference: string): boolean {
    return !!identityReference && identityReference.trim() !== "";
  }

  identityFederationHealth(): boolean {
    return this.sandboxConnected;
  }
  contextSandboxHandshake(contextReference: string, contractVersion: string): "ACTIVE" | "DENIED" | "INVALID" | "UNKNOWN" {
    if (contractVersion !== this.version()) return "DENIED";
    if (!contextReference || contextReference.trim() === "") return "INVALID";
    return "ACTIVE";
  }

  validateFederatedContext(contextReference: string): boolean {
    return !!contextReference && contextReference.trim() !== "";
  }

  requestCapabilityAccess(capabilityReference: string, contextReference: string): "ACTIVE" | "DENIED" | "INVALID" | "UNKNOWN" {
    if (!capabilityReference || capabilityReference.trim() === "") return "INVALID";
    if (!contextReference || contextReference.trim() === "") return "INVALID";
    return "ACTIVE";
  }

  capabilityFederationHealth(): boolean {
    return this.sandboxConnected;
  }
  externalConnect(): "CONNECTED" | "DISCONNECTED" | "REJECTED" | "UNKNOWN" | "FAIL_CLOSED" {
    this.sandboxConnected = true;
    return "CONNECTED";
  }

  externalHealth(): boolean {
    return this.sandboxConnected;
  }

  externalVersion(): string {
    return this.version();
  }

  externalHandshake(contractVersion: string): "CONNECTED" | "DISCONNECTED" | "REJECTED" | "UNKNOWN" | "FAIL_CLOSED" {
    if (contractVersion !== this.version()) return "REJECTED";
    return "CONNECTED";
  }
  getIntegrationReadiness(): "not_ready" | "ready" | "blocked" {
    return this.readinessStatus;
  }

  validateExternalBoundary(): boolean {
    // Neutral boundary check: no verticals or Core L1.
    return true;
  }

  getAuthorityMap(): { identity: string; context: string; capability: string; businessData: string } {
    return {
      identity: "System",
      context: "System Context Engine",
      capability: "System Runtime",
      businessData: "One Repository",
    };
  }
  externalClientConnect(): "CONNECTED" | "DISCONNECTED" | "REJECTED" | "UNKNOWN" | "FAIL_CLOSED" {
    return "CONNECTED";
  }

  externalClientHealth(): boolean {
    return true;
  }

  externalClientVersion(): string {
    return this.version();
  }

  externalClientHandshake(contractVersion: string): "CONNECTED" | "DISCONNECTED" | "REJECTED" | "UNKNOWN" | "FAIL_CLOSED" {
    if (contractVersion !== this.version()) return "REJECTED";
    return "CONNECTED";
  }
  externalIdentityHandshake(identityReference: string, contractVersion: string): "IDENTITY_MATCHED" | "IDENTITY_UNKNOWN" | "IDENTITY_REJECTED" | "UNAVAILABLE" | "FAIL_CLOSED" {
    if (contractVersion !== this.version()) return "IDENTITY_REJECTED";
    if (!identityReference || identityReference.trim() === "") return "IDENTITY_UNKNOWN";
    return "IDENTITY_MATCHED";
  }

  externalIdentityHealth(): boolean {
    return true;
  }

  externalIdentityMapping(identityReference: string): string {
    return `system:${identityReference}`;
  }

  externalIdentityStatus(): "IDENTITY_MATCHED" | "IDENTITY_UNKNOWN" | "IDENTITY_REJECTED" | "UNAVAILABLE" | "FAIL_CLOSED" | "UNKNOWN" {
    return "IDENTITY_MATCHED";
  }
  externalContextHandshake(contextReference: string, contractVersion: string): "CONTEXT_MATCHED" | "CONTEXT_UNKNOWN" | "CONTEXT_REJECTED" | "INCOMPATIBLE" | "UNAVAILABLE" | "FAIL_CLOSED" {
    if (contractVersion !== this.version()) return "CONTEXT_REJECTED";
    if (!contextReference || contextReference.trim() === "") return "CONTEXT_UNKNOWN";
    return "CONTEXT_MATCHED";
  }

  externalContextHealth(): boolean {
    return true;
  }

  externalContextMapping(contextReference: string): string {
    return `ctx:${contextReference}`;
  }

  externalContextStatus(): "CONTEXT_MATCHED" | "CONTEXT_UNKNOWN" | "CONTEXT_REJECTED" | "INCOMPATIBLE" | "UNAVAILABLE" | "FAIL_CLOSED" | "UNKNOWN" {
    return "CONTEXT_MATCHED";
  }
  externalContextCompatibility(contextReference: string): boolean {
    return !!contextReference && contextReference.trim() !== "";
  }
  externalCapabilityHandshake(capabilityReference: string, contractVersion: string): "CAPABILITY_AVAILABLE" | "CAPABILITY_UNKNOWN" | "CAPABILITY_REJECTED" | "CAPABILITY_DISABLED" | "UNAVAILABLE" | "FAIL_CLOSED" {
    if (contractVersion !== this.version()) return "CAPABILITY_REJECTED";
    if (!capabilityReference || capabilityReference.trim() === "") return "CAPABILITY_UNKNOWN";
    return "CAPABILITY_AVAILABLE";
  }

  externalCapabilityHealth(): boolean {
    return true;
  }

  externalCapabilityMapping(capabilityReference: string): string {
    return `cap:${capabilityReference}`;
  }

  externalCapabilityStatus(): "CAPABILITY_AVAILABLE" | "CAPABILITY_UNKNOWN" | "CAPABILITY_REJECTED" | "CAPABILITY_DISABLED" | "UNAVAILABLE" | "FAIL_CLOSED" | "UNKNOWN" {
    return "CAPABILITY_AVAILABLE";
  }
}
