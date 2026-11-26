/**
 * @fileoverview One External Connector Client (BLOQUE 91-95).
 * Neutral client. No direct DB/model access. Sandbox (no real HTTP).
 */

export interface OneExternalConnectorClient {
  connect(): "CONNECTED" | "DISCONNECTED" | "REJECTED" | "UNKNOWN" | "FAIL_CLOSED";
  disconnect(): "CONNECTED" | "DISCONNECTED" | "REJECTED" | "UNKNOWN" | "FAIL_CLOSED";
  health(): boolean;
  version(): string;
  handshake(contractVersion: string): "CONNECTED" | "DISCONNECTED" | "REJECTED" | "UNKNOWN" | "FAIL_CLOSED";
}

export class DefaultOneExternalConnectorClient implements OneExternalConnectorClient {
  private connected = false;
  private supportedVersion = "1.0.0";

  connect(): "CONNECTED" | "DISCONNECTED" | "REJECTED" | "UNKNOWN" | "FAIL_CLOSED" {
    this.connected = true;
    return "CONNECTED";
  }

  disconnect(): "CONNECTED" | "DISCONNECTED" | "REJECTED" | "UNKNOWN" | "FAIL_CLOSED" {
    this.connected = false;
    return "DISCONNECTED";
  }

  health() {
    return this.connected;
  }

  version() {
    return this.supportedVersion;
  }

  handshake(contractVersion: string) {
    if (contractVersion !== this.supportedVersion) return "REJECTED";
    return "CONNECTED";
  }
}