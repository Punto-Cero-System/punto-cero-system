export type CoreTransportUnavailableReason =
  | 'missing_service_identity'
  | 'missing_server_verification'
  | 'transport_not_configured'

export type CoreTransportResult =
  | { readonly status: number; readonly contentType: string; readonly body: string }
  | { readonly status: 'CORE_BRIDGE_TRANSPORT_UNAVAILABLE'; readonly reason: CoreTransportUnavailableReason }

// The infrastructure implementation must authenticate both peers on each request.
export interface AuthenticatedCoreTransport {
  post(url: string, body: string, signal: AbortSignal): Promise<CoreTransportResult>
}
