import { ExecutionCapacity } from './execution-capacity'
import { sendJson } from './response-boundary'
import { createServer as createHttpsServer } from 'node:https'
import { readFileSync } from 'node:fs'
import { withinAdmission } from './governed-authorities'
import { currentSessionReference, requireExecutionSession } from './execution-session'
import { requireCoreConsumerProof } from './consumer-proof-context'
import { readConsumerProofHeaders, sha256 } from './consumer-proof'
import { RequestConsumerTrustAuthority, RequestConsumerTrustValidator, withVerifiedConsumerProof } from './consumer-proof-context'
import { withVerifiedExecutionSession } from './execution-session'
import { createSessionWorkspaceQuery } from './session-workspace-query'
import { readArtifact } from './artifact'
import {
  isConsumerIntegrationRequest,
  ConsumerTrustValidationError,
  type ConsumerInitialContext,
  type ConsumerIntegrationRequest,
  type RuntimeApplicationOperation,
} from 'punto-cero-runtime-application'
import { RuntimePersistenceUnavailableError } from 'punto-cero-runtime-application/dist/orchestration/RuntimePersistenceSession';
import {
  initializeRuntimeComposition,
  shutdownRuntimeComposition,
  getRuntimeComposition,
  refreshReadiness,
} from './runtime-composition'
import * as http from 'http'
import process from 'node:process'

interface SystemRuntimeConfig {
  port?: number
  host?: string
}

const artifact = readArtifact()
let server: http.Server
let readyState: 'healthy' | 'unhealthy' | 'degraded' = 'unhealthy'

function readJsonBody(req: http.IncomingMessage): Promise<{ body: Record<string, unknown>; bodyDigest: string; rawBody: string }> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    const limit = 1024 * 1024

    req.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > limit) {
        reject(new Error('request_too_large'))
        // Drain without retaining more data so the client receives HTTP 413.
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (size > limit) return
      try {
        const raw = Buffer.concat(chunks)
        const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(raw)
        if (text.length === 0) {
          reject(new Error('invalid_json'))
          return
        }
        const value = JSON.parse(text) as unknown
        if (typeof value !== 'object' || value === null || Array.isArray(value)) {
          reject(new Error('invalid_json'))
          return
        }
        resolve({body: value as Record<string, unknown>, bodyDigest: sha256(raw), rawBody: text})
      } catch {
        reject(new Error('invalid_json'))
      }
    })
    req.on('error', () => reject(new Error('request_read_failed')))
  })
}

const executionCapacity = new ExecutionCapacity(5, 20000)

async function handleExecuteQuery(
  req: http.IncomingMessage,
  res: http.ServerResponse,
): Promise<void> {
  const composition = getRuntimeComposition()
  if (composition.universalAdapter === undefined) {
    sendJson(res, 503, {
      status: 'composition_not_ready',
      message: 'Runtime L2 Core composition is not ready',
    })
    return
  }

  let body: Record<string, unknown>
  let bodyDigest: string
  let rawBody: string
  try {
    const parsed = await readJsonBody(req)
    body = parsed.body
    bodyDigest = parsed.bodyDigest
    rawBody = parsed.rawBody
  } catch (error) {
    const message = error instanceof Error ? error.message : 'invalid_request'
    sendJson(res, message === 'request_too_large' ? 413 : 400, {
      status: 'invalid_request',
      message,
    })
    return
  }

  if (!isConsumerIntegrationRequest(body)) {
    sendJson(res, 400, {
      status: 'invalid_request',
      message: 'Consumer integration request has an invalid structure',
    })
    return
  }

  const { requestId, consumerId, operation } = body

  if (operation.kind !== 'core-execution') {
    sendJson(res, 400, {
      status: 'unsupported_operation',
      message: 'Only core-execution is supported by the HTTP entrypoint',
    })
    return
  }

  // Test loopback exercises the full rejection pipeline. External traffic
  // must pass the production checks before any operation is dispatched.
  const localTest = process.env.CORE_HTTP_ENVIRONMENT === 'test'
    && process.env.CORE_HTTP_ALLOW_INSECURE_LOOPBACK === 'true'
    && req.socket.remoteAddress === '127.0.0.1'
  const started = Date.now()
  let slot = false
  try {
    // Bound remote readiness probes as well as authority resolution/dispatch.
    // Excess traffic must not make a healthy composition fail readiness.
    if (!localTest) {
      slot = await executionCapacity.acquire()
      if (!slot) {
        sendJson(res, 429, { status: 'runtime_busy', admitted: false })
        return
      }
      if (res.destroyed) return
    }
    let ready = localTest
    if (!localTest) {
      try {
        const refreshed = await refreshReadiness()
        ready = refreshed === composition && refreshed.ready
      } catch {
        sendJson(res, 503, { status: 'composition_not_ready' })
        return
      }
    }
    // Explicit local proof diagnostic: verifies the same signed execution
    // envelope but never dispatches an operation and never returns HTTP 200.
    const proofDiagnostic = !ready && process.env.CORE_HTTP_ENVIRONMENT === 'development'
      && process.env.RUNTIME_CONSUMER_PROOF_DIAGNOSTIC === 'true'
      && req.socket.remoteAddress === '127.0.0.1'
    if (!ready && !proofDiagnostic) {
      sendJson(res, 503, { status: 'composition_not_ready' })
      return
    }

    const runtimeOperation: RuntimeApplicationOperation = {
      kind: 'core-execution',
      request: {
        requestId: typeof operation.request.requestId === 'string'
          ? operation.request.requestId
          : requestId,
        consumerId,
        timestamp: typeof operation.request.timestamp === 'string'
          ? operation.request.timestamp
          : new Date().toISOString(),
        payload: operation.request.payload,
      },
    }

    const integrationRequest: ConsumerIntegrationRequest<
      RuntimeApplicationOperation,
      ConsumerInitialContext
    > = {
      requestId,
      consumerId,
      principalReference: body.principalReference,
      credentialReference: body.credentialReference,
      ...(body.identityReference === undefined
        ? {}
        : { identityReference: body.identityReference }),
      ...(body.contextReference === undefined
        ? {}
        : { contextReference: body.contextReference }),
      integrationMetadata: body.integrationMetadata,
      initialContext: {},
      operation: runtimeOperation,
    }

    const adapter = composition.universalAdapter
    const dispatch = () => adapter.execute(integrationRequest)
    // Test loopback still exercises the existing trust rejection pipeline, but
    // the outbound adapter will never execute without a verified session.
    let response: Awaited<ReturnType<typeof dispatch>>
    if (localTest) {
      response = await dispatch()
    } else {
      const auth = req.headersDistinct.authorization
      const ids = req.headersDistinct['x-request-id']
      if (auth?.length !== 1 || ids?.length !== 1 || ids[0] !== requestId) {
        sendJson(res, 401, { status: 'session_rejected' })
        return
      }
      if (!composition.resolveOneSession) {
        sendJson(res, 503, { status: 'identity_unavailable' })
        return
      }
      const proof = readConsumerProofHeaders(req.headersDistinct)
      if (!proof) {
        sendJson(res, 401, { status: 'consumer_untrusted' })
        return
      }
      const proofAuthority = composition.consumerProofAuthority
      if (!proofAuthority) {
        sendJson(res, 503, { status: 'consumer_trust_unavailable' })
        return
      }
      if (!proofDiagnostic) {
        if (res.destroyed || composition !== getRuntimeComposition() || !composition.ready) {
          if (!res.destroyed) sendJson(res, 503, {status: 'composition_not_ready'})
          return
        }
      }
      const result = await withVerifiedExecutionSession(
        composition.resolveOneSession, auth[0], ids[0], integrationRequest.principalReference,
        consumerId, () => withVerifiedConsumerProof(proofAuthority, {
          ...proof, authorization: auth[0], requestId, consumerId,
          credentialReference: integrationRequest.credentialReference, bodyDigest,
        }, async () => {
          if (!proofDiagnostic) {
            const request = runtimeOperation.request.payload
            const session = requireExecutionSession(request)
            const receipt = await composition.governed?.admitProof(request, session, requireCoreConsumerProof(request, session))
            if (!receipt || receipt.sessionReference !== currentSessionReference() ||
                composition !== getRuntimeComposition() || !composition.ready) return undefined
            return withinAdmission(receipt, () => adapter.execute({
              ...integrationRequest, principalReference: receipt.sessionReference,
              identityReference: receipt.principalReference,
              initialContext: { workspaceId: receipt.workspaceReference, licenseId: receipt.licenseReference,
                requestedCapabilityIds: [receipt.capabilityReference] },
            }))
          }
          const lookup = { requestId, credentialReference: integrationRequest.credentialReference }
          const resolution = await new RequestConsumerTrustAuthority().validate(lookup)
          const principal = await new RequestConsumerTrustValidator().validate(lookup)
          if (resolution.status !== 'resolved' || resolution.resolution.consumerId !== consumerId ||
              principal.consumerId !== consumerId) {
            throw new ConsumerTrustValidationError('rejected', 'Consumer proof binding mismatch')
          }
          return undefined
        }, rawBody),
      )
      if (result.status !== 'verified') {
        sendJson(res, result.status === 'unavailable' ? 503 : 401,
          { status: result.status === 'unavailable' ? 'identity_unavailable' : 'session_rejected' })
        return
      }
      if (result.value.status !== 'verified') {
        sendJson(res, result.value.status === 'unavailable' ? 503 : 401,
          { status: result.value.status === 'unavailable' ? 'consumer_trust_unavailable' : 'consumer_untrusted' })
        return
      }
      if (proofDiagnostic) {
        sendJson(res, 503, { status: 'composition_not_ready',
          consumerProofVerified: true, admissionGranted: false })
        return
      }
      if (result.value.value === undefined) {
        sendJson(res, 503, { status: 'composition_not_ready' })
        return
      }
      response = result.value.value
      if (!('kind' in response.response) || response.response.kind !== 'core-execution' ||
          !response.response.execution.constancias.length) {
        sendJson(res, 503, { status: 'execution_unavailable' })
        return
      }
    }
    sendJson(res, 200, {
      status: 'ok',
      data: response as unknown as Record<string, unknown>,
    })
  } catch (error) {
    if (error instanceof ConsumerTrustValidationError) {
      const unavailable = error.code === 'unavailable'
      sendJson(res, unavailable ? 503 : 401, {
        status: unavailable ? 'consumer_trust_unavailable' : 'consumer_untrusted',
        message: unavailable
          ? error instanceof RuntimePersistenceUnavailableError
            ? error.message
            : 'Consumer trust validation is not configured'
          : 'Consumer trust validation rejected the caller',
      })
      return
    }

    const correlation = sha256(requestId)
    const reason = error instanceof Error && error.message === 'Core evidence unavailable'
      ? 'evidence' : error instanceof Error && error.name === 'CoreHttpTransportError'
        ? ('kind' in error && error.kind === 'timeout' ? 'timeout' : 'connection')
        : error instanceof Error && error.name === 'CoreHttpStatusError' ? 'http' : 'dispatch'
    console.warn(JSON.stringify({event: 'execution_unconfirmed', correlation, reason, elapsedMs: Date.now() - started}))
    sendJson(res, 502, {
      correlation, outcome: 'unknown', retryable: false,
      status: 'core_execution_failed',
      message: 'Core execution failed',
    })
  } finally {
    if (slot) executionCapacity.release()
  }
}

// Development-only diagnostic; never issues credentials or grants admission.
async function handleIdentityResolution(req: http.IncomingMessage, res: http.ServerResponse) {
  if (process.env.CORE_HTTP_ENVIRONMENT !== 'development' ||
      process.env.RUNTIME_IDENTITY_DIAGNOSTIC !== 'true' ||
      req.socket.remoteAddress !== '127.0.0.1') {
    sendJson(res, 404, { status: 'not_found' })
    return
  }
  const auth = req.headersDistinct.authorization
  const ids = req.headersDistinct['x-request-id']
  if (auth?.length !== 1 || ids?.length !== 1 ||
      req.headers['transfer-encoding'] !== undefined ||
      (req.headers['content-length'] !== undefined && req.headers['content-length'] !== '0')) {
    sendJson(res, 400, { status: 'invalid_request' })
    return
  }
  const composition = getRuntimeComposition()
  try {
    const result = await composition.resolveOneSession?.(auth[0], ids[0])
    if (composition !== getRuntimeComposition() || !result || result.status === 'unavailable') {
      sendJson(res, 503, { status: 'identity_unavailable' })
    } else if (result.status === 'rejected') {
      sendJson(res, 401, { status: 'session_rejected' })
    } else {
      sendJson(res, 200, { status: 'verified', principalReference: result.principalReference,
        sessionReference: result.sessionReference, expiresAt: result.expiresAt })
    }
  } catch {
    sendJson(res, 503, { status: 'identity_unavailable' })
  }
}

// Local diagnostic only: workspace resolution is not authorization.
async function handleWorkspaceResolution(req: http.IncomingMessage, res: http.ServerResponse) {
  if (process.env.CORE_HTTP_ENVIRONMENT !== 'development' ||
      process.env.RUNTIME_WORKSPACE_DIAGNOSTIC !== 'true' ||
      req.socket.remoteAddress !== '127.0.0.1') {
    sendJson(res, 404, { status: 'not_found' })
    return
  }
  const auth = req.headersDistinct.authorization
  const ids = req.headersDistinct['x-request-id']
  const refs = req.headersDistinct['x-workspace-reference']
  if (auth?.length !== 1 || ids?.length !== 1 || refs?.length !== 1 ||
      req.headers['transfer-encoding'] !== undefined ||
      (req.headers['content-length'] !== undefined && req.headers['content-length'] !== '0')) {
    sendJson(res, 400, { status: 'invalid_request' })
    return
  }
  const composition = getRuntimeComposition()
  try {
    if (!composition.resolveOneSession || !composition.governed) {
      sendJson(res, 503, { status: 'workspace_unavailable' })
      return
    }
    const result = await createSessionWorkspaceQuery(composition.resolveOneSession, composition.governed)(auth[0], ids[0], refs[0])
    if (composition !== getRuntimeComposition() || result.status === 'unavailable') {
      sendJson(res, 503, { status: 'workspace_unavailable' })
    } else if (result.status === 'resolved') {
      sendJson(res, 200, { status: 'resolved', workspaceReference: result.workspaceReference, admissionGranted: false })
    } else {
      sendJson(res, 403, { status: 'rejected' })
    }
  } catch {
    sendJson(res, 503, { status: 'workspace_unavailable' })
  }
}

function handleRequest(req: http.IncomingMessage, res: http.ServerResponse): void {
  const url = req.url ?? '/'
  const method = req.method ?? 'GET'

  if (method === 'GET' && url === '/health/live') {
    sendJson(res, 200, { status: 'ok' })
    return
  }

  if (method === 'GET' && url === '/health/ready') {
    void refreshReadiness().then(composition => {
      const ready = readyState !== 'unhealthy' && composition.ready
      if (readyState !== 'unhealthy') readyState = ready ? 'healthy' : 'degraded'
      sendJson(res, ready ? 200 : 503, { status: readyState, gates: composition.gates })
    })
    return
  }

  if (method === 'GET' && url === '/runtime/info') {
    sendJson(res, 200, {
      service: 'punto-cero-system-runtime',
      version: '0.1.0',
      artifact,
      environment: process.env.CORE_HTTP_ENVIRONMENT ?? 'unknown',
    })
    return
  }

  if (method === 'POST' && url === '/runtime/identity/resolve') {
    void handleIdentityResolution(req, res)
    return
  }

  if (method === 'POST' && url === '/runtime/workspace/resolve') {
    void handleWorkspaceResolution(req, res)
    return
  }

  if (method === 'POST' && url === '/runtime/execute') {
    void handleExecuteQuery(req, res)
    return
  }

  res.writeHead(404, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify({ error: 'not_found' }))
}

async function start(config: SystemRuntimeConfig): Promise<void> {
  try {
    await initializeRuntimeComposition()
    readyState = 'degraded'
  } catch (error) {
    readyState = 'unhealthy'
    console.error(
      'System Runtime L2 Core composition failed:',
      error instanceof Error ? error.name : 'unknown',
    )
  }

  const port = config.port
    ?? Number.parseInt(process.env.RUNTIME_PORT ?? process.env.PORT ?? '3456', 10)
  const host = config.host ?? process.env.RUNTIME_HOST ?? '127.0.0.1'

  return new Promise((resolve, reject) => {
    const cert = process.env.RUNTIME_TLS_SERVER_CERT_FILE
    const key = process.env.RUNTIME_TLS_SERVER_KEY_FILE
    if (process.env.CORE_HTTP_ENVIRONMENT === 'production' || cert !== undefined || key !== undefined) {
      if (!cert || !key) throw new Error('Runtime TLS server certificate and key required')
      server = createHttpsServer({cert: readFileSync(cert), key: readFileSync(key),
        minVersion: 'TLSv1.2'}, handleRequest)
    } else {
      server = http.createServer(handleRequest)
    }
    server.requestTimeout = 30000
    server.headersTimeout = 10000

    server.listen(port, host, () => {
      console.log(`System Runtime L2 listening on ${host}:${port}`)
      resolve()
    })

    server.on('error', (err) => {
      readyState = 'unhealthy'
      reject(err)
    })
  })
}

async function stop(): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    if (server) {
      readyState = 'unhealthy'
      server.close((err) => {
        if (err) reject(err)
        else resolve()
      })
    } else {
      resolve()
    }
  })
  await shutdownRuntimeComposition()
}

export { start, stop, readyState }

if (require.main === module) {
  const argPort = parseInt(process.argv[2], 10)
  start({ port: Number.isNaN(argPort) ? undefined : argPort })
    .then(() => {
      process.on('SIGTERM', () => {
        void stop().then(() => process.exit(0)).catch(() => process.exit(1))
      })
      process.on('SIGINT', () => {
        void stop().then(() => process.exit(0)).catch(() => process.exit(1))
      })
    })
    .catch((error) => {
      console.error('Failed to start System Runtime L2:', error)
      process.exit(1)
    })
}
