/**
 * @fileoverview One External Connection Contract (BLOQUE 71-75).
 * Neutral sandbox connection contract. No users/session/private data.
 */

export type OneExternalConnectionStatus =
  | "CONNECTED"
  | "DISCONNECTED"
  | "REJECTED"
  | "UNKNOWN"
  | "FAIL_CLOSED";

export interface OneExternalConnectionRequest {
  consumerId: string;
  connectorVersion: string;
  contractVersion: string;
  timestamp: string;
}

export interface OneExternalConnectionResponse {
  connected: boolean;
  oneVersion: string;
  status: OneExternalConnectionStatus;
  contractVersion: string;
}

export function createOneExternalConnectionRequest(params: {
  consumerId?: string;
  connectorVersion?: string;
  contractVersion?: string;
}): OneExternalConnectionRequest {
  return {
    consumerId: params.consumerId ?? "punto-cero-one",
    connectorVersion: params.connectorVersion ?? "1.0.0",
    contractVersion: params.contractVersion ?? "1.0.0",
    timestamp: new Date().toISOString(),
  };
}