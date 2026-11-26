/**
 * @fileoverview One Handshake Contract (BLOQUE 56-60).
 * Neutral sandbox handshake. No users, no session, no private data.
 */

export interface OneHandshakeRequest {
  consumerId: string;
  systemVersion: string;
  connectorVersion: string;
  contractVersion: string;
  timestamp: string;
}

export interface OneHandshakeResponse {
  accepted: boolean;
  consumerId: string;
  oneVersion: string;
  contractVersion: string;
  capabilities: string[];
}

export function createOneHandshakeRequest(params: {
  consumerId?: string;
  systemVersion?: string;
  connectorVersion?: string;
  contractVersion?: string;
}): OneHandshakeRequest {
  return {
    consumerId: params.consumerId ?? "punto-cero-one",
    systemVersion: params.systemVersion ?? "1.0.0",
    connectorVersion: params.connectorVersion ?? "1.0.0",
    contractVersion: params.contractVersion ?? "1.0.0",
    timestamp: new Date().toISOString(),
  };
}