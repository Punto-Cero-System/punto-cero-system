/**
 * @fileoverview One External Adapter (BLOQUE 71-75).
 * Neutral frontier between System and One. No business logic. No external HTTP.
 */

export type OneExternalAdapterStatus =
  | "CONNECTED"
  | "DISCONNECTED"
  | "REJECTED"
  | "UNKNOWN"
  | "FAIL_CLOSED";

export interface OneExternalAdapter {
  connect(): OneExternalAdapterStatus;
  disconnect(): OneExternalAdapterStatus;
  health(): boolean;
  version(): string;
  handshake(contractVersion: string): OneExternalAdapterStatus;
}

export class DefaultOneExternalAdapter implements OneExternalAdapter {
  private supportedVersion = "1.0.0";
  private connected = false;

  connect(): OneExternalAdapterStatus {
    this.connected = true;
    return "CONNECTED";
  }

  disconnect(): OneExternalAdapterStatus {
    this.connected = false;
    return "DISCONNECTED";
  }

  health(): boolean {
    return this.connected;
  }

  version(): string {
    return this.supportedVersion;
  }

  handshake(contractVersion: string): OneExternalAdapterStatus {
    if (contractVersion !== this.supportedVersion) return "REJECTED";
    return "CONNECTED";
  }
}