/**
 * @fileoverview One External Transport Contract (BLOQUE 91-95).
 * Neutral transport contract. No business logic.
 */

export type OneExternalTransportStatus =
  | "CONNECTED"
  | "DISCONNECTED"
  | "UNAVAILABLE"
  | "REJECTED"
  | "FAIL_CLOSED";

export interface OneExternalTransportRequest {
  contractVersion: string;
  consumerId: string;
  connectorVersion: string;
  requestId: string;
  timestamp: string;
}

export interface OneExternalTransportResponse {
  status: OneExternalTransportStatus;
  oneVersion: string;
  contractVersion: string;
  timestamp: string;
}

export function createOneExternalTransportRequest(params: {
  consumerId?: string;
  connectorVersion?: string;
  contractVersion?: string;
}): OneExternalTransportRequest {
  return {
    contractVersion: params.contractVersion ?? "1.0.0",
    consumerId: params.consumerId ?? "punto-cero-one",
    connectorVersion: params.connectorVersion ?? "1.0.0",
    requestId: `req-${Date.now()}`,
    timestamp: new Date().toISOString(),
  };
}