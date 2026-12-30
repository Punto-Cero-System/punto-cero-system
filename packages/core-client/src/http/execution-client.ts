import type { CoreClientConfig, CoreExecutionSession, CoreConsumerProofTransport } from '../types'
import type { ExecutionRequestWire, ExecutionResultWire } from '../types/execution'
import {
  CoreWireValidationError,
  deserializeExecutionResult,
  serializeExecutionRequest,
} from '../wire/execution'

const EXECUTION_PATH = '/api/v1/ejecutar'
const MAX_HTTP_BODY_BYTES = 1_048_576

type NodeRequire = (moduleName: string) => any
type HttpsAgentLike = {
  destroy?: () => void
  options?: Record<string, unknown>
}

function getNodeRequire(): NodeRequire | undefined {
  const runtime = globalThis as typeof globalThis & {
    process?: {
      getBuiltinModule?: (moduleName: string) => unknown
    }
  }
  if (runtime.process?.getBuiltinModule === undefined) return undefined
  return ((moduleName: string) =>
    runtime.process?.getBuiltinModule?.(moduleName)) as NodeRequire
}

function readTlsFile(path: string, description: string): string {
  const nodeRequire = getNodeRequire()
  if (nodeRequire === undefined) {
    throw new CoreHttpConfigurationError(
      `TLS ${description} file requires the Node.js runtime`,
    )
  }
  try {
    const fs = nodeRequire('node:fs') as {
      readFileSync: (filePath: string, encoding: 'utf8') => string
    }
    return fs.readFileSync(path, 'utf8')
  } catch {
    throw new CoreHttpConfigurationError(
      `Unable to read TLS ${description} file: ${path}`,
    )
  }
}

function resolveTlsMaterial(config: CoreClientConfig): {
  ca?: string
  cert?: string
  key?: string
  servername?: string
  rejectUnauthorized: boolean
} {
  const tls = config.tls
  if (tls === undefined) {
    return { rejectUnauthorized: true }
  }

  if (tls.ca !== undefined && tls.caFile !== undefined) {
    throw new CoreHttpConfigurationError(
      'TLS configuration must use ca or caFile, not both',
    )
  }
  if (tls.clientCert !== undefined && tls.clientCertFile !== undefined) {
    throw new CoreHttpConfigurationError(
      'mTLS configuration must use clientCert or clientCertFile, not both',
    )
  }
  if (tls.clientKey !== undefined && tls.clientKeyFile !== undefined) {
    throw new CoreHttpConfigurationError(
      'mTLS configuration must use clientKey or clientKeyFile, not both',
    )
  }

  const ca = tls.ca !== undefined
    ? tls.ca
    : tls.caFile !== undefined
      ? readTlsFile(tls.caFile, 'CA')
      : undefined
  const cert = tls.clientCert !== undefined
    ? tls.clientCert
    : tls.clientCertFile !== undefined
      ? readTlsFile(tls.clientCertFile, 'client certificate')
      : undefined
  const key = tls.clientKey !== undefined
    ? tls.clientKey
    : tls.clientKeyFile !== undefined
      ? readTlsFile(tls.clientKeyFile, 'client key')
      : undefined

  if ((cert === undefined) !== (key === undefined)) {
    throw new CoreHttpConfigurationError(
      'mTLS requires both client certificate and client key',
    )
  }

  return {
    ca,
    cert,
    key,
    servername: tls.serverName,
    rejectUnauthorized: tls.rejectUnauthorized ?? true,
  }
}

export class CoreHttpConfigurationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CoreHttpConfigurationError'
  }
}

export class CoreHttpStatusError extends Error {
  readonly kind = 'http' as const
  readonly sendState: 'not-sent' | 'outcome-unknown'

  constructor(
    readonly status: number,
    readonly requestId: string | null,
    sendState?: 'not-sent' | 'outcome-unknown',
  ) {
    super(`Core HTTP Host returned status ${status}`)
    this.name = 'CoreHttpStatusError'
    this.sendState = sendState
      ?? (status >= 400 && status < 500 ? 'not-sent' : 'outcome-unknown')
  }
}

export class CoreHttpTransportError extends Error {
  readonly sendState = 'outcome-unknown' as const

  constructor(
    readonly kind: 'connection' | 'timeout',
    readonly requestId: string | null,
  ) {
    super(`Core HTTP ${kind} failure; execution outcome is unknown`)
    this.name = 'CoreHttpTransportError'
  }
}

export class CoreHttpContractError extends Error {
  constructor(
    message: string,
    readonly requestId: string | null,
    readonly path?: string,
    readonly validationCode?: string,
  ) {
    super(message)
    this.name = 'CoreHttpContractError'
  }
}

function validateExecutionInput(request: ExecutionRequestWire): string {
  if (request.solicitud === null) {
    throw new CoreWireValidationError('$.solicitud', 'HTTP v1 requires a request object')
  }
  const requestId = request.solicitud.referencia
  if (
    typeof requestId !== 'string'
    || !/^[\x21-\x7e]{1,128}$/.test(requestId)
  ) {
    throw new CoreWireValidationError(
      '$.solicitud.referencia',
      'HTTP v1 requires a 1-128 character visible ASCII correlation reference',
    )
  }
  for (const field of [
    'referencia_consumidor',
    'referencia_identidad',
    'accion',
    'capacidad',
  ] as const) {
    const value = request[field]
    if (typeof value !== 'string' || value.length === 0) {
      throw new CoreWireValidationError(`$.${field}`, 'HTTP v1 requires a non-empty string')
    }
  }
  return requestId
}

function isLoopbackHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  return normalized === '127.0.0.1'
    || normalized === 'localhost'
    || normalized.endsWith('.localhost')
    || normalized === '::1'
    || normalized === '0:0:0:0:0:0:0:1'
}

function validateEndpoint(config: CoreClientConfig): URL {
  if (config.transport !== 'http') {
    throw new CoreHttpConfigurationError('HTTP transport requires transport=http')
  }
  for (const [name, timeout] of [
    ['timeout', config.timeout],
    ['connectTimeout', config.connectTimeout ?? config.timeout],
    ['responseTimeout', config.responseTimeout ?? config.timeout],
  ] as const) {
    if (!Number.isSafeInteger(timeout) || timeout <= 0) {
      throw new CoreHttpConfigurationError(`${name} must be a positive safe integer`)
    }
  }

  let endpoint: URL
  try {
    endpoint = new URL(config.endpoint)
  } catch {
    throw new CoreHttpConfigurationError('endpoint must be a valid absolute URL')
  }
  if (
    endpoint.username !== ''
    || endpoint.password !== ''
    || endpoint.search !== ''
    || endpoint.hash !== ''
  ) {
    throw new CoreHttpConfigurationError(
      'Core endpoint must not contain credentials, query or fragment',
    )
  }
  if (endpoint.pathname === '/') endpoint.pathname = EXECUTION_PATH

  const environment = config.environment ?? 'test'
  const loopback = isLoopbackHostname(endpoint.hostname)

  if (config.tls?.ca !== undefined && config.tls.caFile !== undefined) {
    throw new CoreHttpConfigurationError('TLS configuration must use ca or caFile, not both')
  }
  if (
    config.tls?.clientCert !== undefined
    && config.tls.clientCertFile !== undefined
  ) {
    throw new CoreHttpConfigurationError(
      'mTLS configuration must use clientCert or clientCertFile, not both',
    )
  }
  if (
    config.tls?.clientKey !== undefined
    && config.tls.clientKeyFile !== undefined
  ) {
    throw new CoreHttpConfigurationError(
      'mTLS configuration must use clientKey or clientKeyFile, not both',
    )
  }
  if (config.tls?.serverName !== undefined && config.tls.serverName.trim().length === 0) {
    throw new CoreHttpConfigurationError('TLS serverName must not be empty')
  }

  if (environment === 'test') {
    if (
      config.allowInsecureLoopback !== true
      || endpoint.protocol !== 'http:'
      || !loopback
      || endpoint.pathname !== EXECUTION_PATH
    ) {
      throw new CoreHttpConfigurationError(
        `Test transport requires http://127.0.0.1:<port>/${EXECUTION_PATH.slice(1)} and explicit insecure-loopback opt-in`,
      )
    }
  } else if (environment === 'development') {
    if (endpoint.protocol === 'http:' && (!loopback || config.allowInsecureLoopback !== true)) {
      throw new CoreHttpConfigurationError(
        'Development HTTP transport is allowed only for explicit loopback test opt-in',
      )
    }
    if (endpoint.protocol !== 'https:' && endpoint.protocol !== 'http:') {
      throw new CoreHttpConfigurationError('Development transport requires HTTP or HTTPS')
    }
  } else if (environment === 'production') {
    if (endpoint.protocol !== 'https:' || loopback) {
      throw new CoreHttpConfigurationError(
        'Production transport requires HTTPS and must not use a loopback endpoint',
      )
    }
    if (config.allowInsecureLoopback === true) {
      throw new CoreHttpConfigurationError(
        'Production transport must not enable insecure loopback',
      )
    }
    if (config.tls?.rejectUnauthorized === false) {
      throw new CoreHttpConfigurationError(
        'Production transport must verify TLS certificates',
      )
    }
    if (config.tls?.ca === undefined && config.tls?.caFile === undefined) {
      throw new CoreHttpConfigurationError(
        'Production transport requires a configured CA trust source',
      )
    }
    if (config.tls.serverName === undefined || config.tls.serverName.trim().length === 0) {
      throw new CoreHttpConfigurationError(
        'Production transport requires an explicit TLS server name',
      )
    }
    const clientCert =
      config.tls.clientCert ?? config.tls.clientCertFile
    const clientKey =
      config.tls.clientKey ?? config.tls.clientKeyFile
    if (
      (clientCert === undefined) !== (clientKey === undefined)
    ) {
      throw new CoreHttpConfigurationError(
        'mTLS requires both client certificate and client key',
      )
    }
  } else {
    throw new CoreHttpConfigurationError('Unsupported Core HTTP environment')
  }
  return endpoint
}

async function readBoundedResponse(
  response: Response,
  requestId: string | null,
): Promise<string> {
  const declaredLength = response.headers.get('content-length')
  if (declaredLength !== null) {
    if (!/^\d+$/.test(declaredLength) || Number(declaredLength) > MAX_HTTP_BODY_BYTES) {
      throw new CoreHttpContractError(
        'Core response exceeds the HTTP body limit',
        requestId,
      )
    }
  }
  if (response.body === null) return ''

  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > MAX_HTTP_BODY_BYTES) {
        await reader.cancel()
        throw new CoreHttpContractError(
          'Core response exceeds the HTTP body limit',
          requestId,
        )
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }

  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new CoreHttpContractError('Core response is not valid UTF-8', requestId)
  }
}

export class CoreHttpExecutionClient {
  private readonly endpoint: URL
  private readonly connectTimeout: number
  private readonly responseTimeout: number
  private readonly httpsAgent: HttpsAgentLike | undefined
  private readonly sessionTransport: boolean

  constructor(private readonly config: CoreClientConfig) {
    this.endpoint = validateEndpoint(config)
    this.connectTimeout = config.connectTimeout ?? config.timeout
    this.responseTimeout = config.responseTimeout ?? config.timeout
    this.httpsAgent = this.createHttpsAgent()
    const tls = config.tls
    this.sessionTransport = this.endpoint.protocol === 'https:' && this.endpoint.pathname === EXECUTION_PATH &&
      !!tls?.caFile &&
      !!tls.serverName && !!tls.clientCertFile && !!tls.clientKeyFile && tls.rejectUnauthorized === true
  }

  private createHttpsAgent(): HttpsAgentLike | undefined {
    if (this.endpoint.protocol !== 'https:') return undefined

    const nodeRequire = getNodeRequire()
    if (nodeRequire === undefined) {
      throw new CoreHttpConfigurationError(
        'HTTPS Core transport requires the Node.js runtime',
      )
    }

    const material = resolveTlsMaterial(this.config)
    const https = nodeRequire('node:https') as {
      Agent: new (options: Record<string, unknown>) => HttpsAgentLike
    }
    return new https.Agent({
      ca: material.ca,
      cert: material.cert,
      key: material.key,
      servername: material.servername,
      rejectUnauthorized: material.rejectUnauthorized,
    })
  }

  private requestNative(
    url: URL,
    method: 'GET' | 'POST',
    timeout: number,
    requestId: string | null,
    body?: string,
    authorization?: string,
    proof?: CoreConsumerProofTransport,
  ): Promise<{ status: number; headers: Record<string, string | string[] | undefined>; text: string }> {
    const nodeRequire = getNodeRequire()
    if (nodeRequire === undefined) {
      return Promise.reject(new CoreHttpTransportError('connection', requestId))
    }

    const http = url.protocol === 'http:'
      ? nodeRequire('node:http')
      : nodeRequire('node:https')

    return new Promise((resolve, reject) => {
      let timedOut = false
      const headers: Record<string, string | number> = {
        Accept: 'application/json',
      }
      if (authorization !== undefined) headers.Authorization = authorization
      if (proof !== undefined) {
        headers['X-Consumer-Nonce'] = proof.nonce
        headers['X-Consumer-Issued-At'] = proof.issuedAt
        headers['X-Consumer-Proof'] = proof.signature
      }
      if (body !== undefined) {
        headers['Content-Type'] = 'application/json; charset=utf-8'
        headers['Content-Length'] = new TextEncoder().encode(body).length
        if (requestId !== null) headers['X-Request-ID'] = requestId
      }

      let request: any
      const timeoutHandle = setTimeout(() => {
        timedOut = true
        request?.destroy()
      }, timeout)

      request = http.request(
        url,
        {
          method,
          headers,
          agent: url.protocol === 'https:' ? this.httpsAgent : undefined,
        },
        (response: any) => {
          const chunks: any[] = []
          let total = 0
          response.on('data', (chunk: any) => {
            total += chunk.length
            if (total > MAX_HTTP_BODY_BYTES) {
              response.destroy()
              clearTimeout(timeoutHandle)
              reject(new CoreHttpContractError(
                'Core response exceeds the HTTP body limit',
                requestId,
              ))
              return
            }
            chunks.push(chunk)
          })
          response.on('end', () => {
            clearTimeout(timeoutHandle)
            try {
              let total = 0
              for (const chunk of chunks) {
                total += chunk.length
              }
              const bytes = new Uint8Array(total)
              let offset = 0
              for (const chunk of chunks) {
                bytes.set(chunk, offset)
                offset += chunk.length
              }
              const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
              resolve({
                status: response.statusCode ?? 0,
                headers: response.headers,
                text,
              })
            } catch {
              reject(new CoreHttpContractError(
                'Core response is not valid UTF-8',
                requestId,
              ))
            }
          })
          response.on('error', () => {
            clearTimeout(timeoutHandle)
            reject(timedOut
              ? new CoreHttpTransportError('timeout', requestId)
              : new CoreHttpTransportError('connection', requestId))
          })
        },
      )

      request.on('error', () => {
        clearTimeout(timeoutHandle)
        reject(timedOut
          ? new CoreHttpTransportError('timeout', requestId)
          : new CoreHttpTransportError('connection', requestId))
      })

      if (body !== undefined) request.write(body)
      request.end()
    })
  }

  async checkLiveness(): Promise<void> {
    const livenessUrl = new URL('/health/live', this.endpoint.origin)
    const response = await this.requestNative(
      livenessUrl,
      'GET',
      this.connectTimeout,
      null,
    )

    if (response.status !== 200) {
      throw new CoreHttpStatusError(response.status, null, 'not-sent')
    }
    const contentType = String(response.headers['content-type'] ?? '')
      .split(';', 1)[0].trim().toLowerCase()
      if (contentType !== 'application/json') {
        throw new CoreHttpContractError(
          'Core liveness response Content-Type must be application/json',
          null,
        )
      }
    let body: unknown
    try {
      body = JSON.parse(response.text) as unknown
    } catch {
      throw new CoreHttpContractError('Core liveness response is malformed', null)
    }
    if (
      typeof body !== 'object'
      || body === null
      || !('status' in body)
      || body.status !== 'live'
    ) {
      throw new CoreHttpContractError('Core liveness response is invalid', null)
    }
  }

  async execute(request: ExecutionRequestWire, session?: CoreExecutionSession, proof?: CoreConsumerProofTransport): Promise<ExecutionResultWire> {
    let body = serializeExecutionRequest(request)
    let endpoint = this.endpoint
    const requestId = validateExecutionInput(request)
    let authorization: string | undefined
    if (session !== undefined) {
      if (!session || typeof session.authorization !== 'string' ||
          session.authorization.length > 8199 ||
          !/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(session.authorization) ||
          session.requestId !== requestId || !this.sessionTransport) {
        throw new CoreHttpConfigurationError('Invalid authenticated execution binding')
      }
      authorization = session.authorization
    }
    if (proof !== undefined) {
      if (!authorization || !this.sessionTransport || typeof proof.body !== 'string' ||
          !proof.body || new TextEncoder().encode(proof.body).length > MAX_HTTP_BODY_BYTES ||
          !/^[A-Za-z0-9_-]{43}$/.test(proof.nonce) || !/^[1-9][0-9]{0,11}$/.test(proof.issuedAt) ||
          !/^[A-Za-z0-9_-]{86}$/.test(proof.signature)) {
        throw new CoreHttpConfigurationError('Invalid consumer proof transport binding')
      }
      body = proof.body
      endpoint = new URL('/internal/v1/consumer/execute', this.endpoint.origin)
    }
    const response = await this.requestNative(
      endpoint,
      'POST',
      this.responseTimeout,
      requestId,
      body,
      authorization,
      proof,
    )

    if (response.status !== 200) {
      throw new CoreHttpStatusError(response.status, requestId)
    }
    const contentType = String(response.headers['content-type'] ?? '')
      .split(';', 1)[0].trim().toLowerCase()
      if (contentType !== 'application/json') {
        throw new CoreHttpContractError(
          'Core response Content-Type must be application/json',
          requestId,
        )
      }
    if (response.headers['x-request-id'] !== requestId) {
        throw new CoreHttpContractError(
          'Core response X-Request-ID does not match the request',
          requestId,
        )
      }

      try {
        const result = deserializeExecutionResult(response.text)
        if (this.endpoint.protocol === 'https:' && this.config.tls?.clientCertFile) {
          const trace = response.headers['x-core-trace']
          if (typeof trace !== 'string' || !trace || trace !== result.referencia_ejecucion ||
              !result.constancias.length || result.constancias.some(item => item.evidencia?.referencia !== trace)) {
            throw new CoreHttpContractError('Invalid Core trace', requestId)
          }
        }
        return result
      } catch (error) {
        if (error instanceof CoreWireValidationError) {
          throw new CoreHttpContractError(
            error.message,
            requestId,
            error.path,
            error.code,
          )
        }
        throw new CoreHttpContractError('Core response is malformed', requestId)
      }
  }
}
