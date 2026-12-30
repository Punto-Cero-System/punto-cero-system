/**
 * Types - Tipos reutilizables del Core Client.
 */

export interface CoreClientConfig {
  /** Core Host base URL or the full v1 execution URL. */
  endpoint: string
  coreVersion: string
  /** Legacy deadline used when connectTimeout or responseTimeout is omitted. */
  timeout: number
  /** Omitted by legacy callers; an explicit HTTP opt-in is required for real I/O. */
  transport?: CoreTransportMode
  environment?: CoreClientEnvironment
  allowInsecureLoopback?: boolean
  /** Deadline for the HTTP liveness check used during client initialization. */
  connectTimeout?: number
  /** Deadline for the complete Core execution exchange, including Core processing. */
  responseTimeout?: number
  /** Optional TLS identity and trust configuration for HTTPS Core endpoints. */
  tls?: CoreTlsConfig
}

/** Request-local session credential; never part of transport configuration or wire payload. */
export interface CoreExecutionSession {
  readonly authorization: string
  readonly requestId: string
}

/** Exact original application-signed envelope, in memory for a single request. */
export interface CoreConsumerProofTransport {
  readonly body: string
  readonly nonce: string
  readonly issuedAt: string
  readonly signature: string
}

export type CoreTransportMode = 'internal' | 'http'
export type CoreClientEnvironment = 'test' | 'development' | 'production'

export interface CoreTlsConfig {
  /** Custom CA certificate in PEM format. */
  ca?: string
  /** Path to a custom CA certificate PEM file. */
  caFile?: string
  /** Client certificate in PEM format for mTLS. */
  clientCert?: string
  /** Path to a client certificate PEM file for mTLS. */
  clientCertFile?: string
  /** Client private key in PEM format for mTLS. */
  clientKey?: string
  /** Path to a client private key PEM file for mTLS. */
  clientKeyFile?: string
  /** TLS server name used for SNI and hostname verification. */
  serverName?: string
  /** Override certificate verification. Defaults to true. */
  rejectUnauthorized?: boolean
}

export interface CoreResponse<T = any> {
  id: string
  success: boolean
  result: T | null
  error: CoreClientError | null
}

export interface Request {
  id: string
  operation: string
  context: Record<string, unknown>
  payload: Record<string, unknown>
}

export interface Response<T = any> {
  id: string
  success: boolean
  result: T | null
  error: CoreClientError | null
}

import { CoreClientError } from '../errors'

export * from './execution'
