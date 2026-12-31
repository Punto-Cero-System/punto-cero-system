import { request } from 'node:https'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import type { CoreClientConfig, ExecutionResultWire, CoreExecutionSession, CoreConsumerProofTransport, ExecutionRequestWire } from 'punto-cero-core-client'
import { CoreBridgeClient } from 'punto-cero-runtime-infrastructure/dist/adapters/core-bridge/CoreBridgeClient'

import { CoreCanonicalIdentityResolver } from 'punto-cero-runtime-infrastructure/dist/adapters/session/CoreCanonicalIdentityResolver'

export interface CoreAdmissionReceipt {
  readonly status: 'admitted'
  readonly tenantReference: string
  readonly issuedAt: string
  readonly expiresAt: string
  readonly admissionReference: string
  readonly policyReference: string
  readonly requestId: string
  readonly principalReference: string
  readonly sessionReference: string
  readonly consumerId: string
  readonly organizationReference: string
  readonly workspaceReference: string
  readonly licenseReference: string
  readonly capabilityReference: string
  readonly credentialReference: string
  readonly nonce: string
  readonly bodyDigest: string
  readonly authorizationDigest: string
  readonly signatureDigest: string
}
const digest = (value: string) => createHash('sha256').update(value).digest('hex')
const ref = (value: unknown): value is string => typeof value === 'string' && /^[!-~]{1,256}$/.test(value)

// Only the governed v1 listener shares execution, probes and private queries.
// Retry only the authenticated read. The operation itself may already be durable.
export async function confirmEvidence(read: CoreBridgeClient['getEvidence'], identifier: string,
                                      deadline: number) {
  const result = await read(identifier)
  if (result.status !== 'UNAVAILABLE' || result.reason !== 'bridge_timeout' ||
      Date.now() + 5000 > deadline) return result
  return read(identifier)
}

export function governedCore(config: CoreClientConfig, bridgeUrl: string) {
  const endpoint = new URL(config.endpoint)
  const bridge = new URL(bridgeUrl)
  const tls = config.tls
  if (config.coreVersion !== '1' || endpoint.protocol !== 'https:' ||
      !['/', '/api/v1/ejecutar'].includes(endpoint.pathname) ||
      bridge.href !== endpoint.origin + '/' || !tls?.caFile || !tls.serverName ||
      !tls.clientCertFile || !tls.clientKeyFile || tls.rejectUnauthorized !== true) {
    throw new Error('Invalid governed Core binding')
  }
  const options = {
    ca: readFileSync(tls.caFile), cert: readFileSync(tls.clientCertFile),
    key: readFileSync(tls.clientKeyFile), servername: tls.serverName,
    rejectUnauthorized: true, agent: false as const,
  }

  function send(url: string, signal: AbortSignal, body?: string, identityHeaders?: Readonly<Record<string, string>>) {
    const target = new URL(url)
    if (target.origin !== endpoint.origin || target.username || target.password) {
      throw new Error('Unexpected Core origin')
    }
    return new Promise<{ status: number, contentType: string, body: string }>((resolve, reject) => {
      const req = request(target, {
        ...options, signal, method: body === undefined && !identityHeaders ? 'GET' : 'POST',
        headers: { ...(body === undefined ? {} : {
          'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body),
        }), ...identityHeaders },
      }, res => {
        const chunks: Buffer[] = []
        let size = 0
        res.on('error', reject)
        res.on('data', (chunk: Buffer) => {
          size += chunk.length
          if (size > (body === undefined && identityHeaders ? 8192 : 65536)) res.destroy(new Error('Core response too large'))
          else chunks.push(chunk)
        })
        res.on('end', () => {
          const trace = res.headers['x-core-trace']
          if (!res.complete || (body !== undefined && res.statusCode === 200 &&
              (typeof trace !== 'string' || !/^[a-f0-9-]{36}$/.test(trace)))) {
            reject(new Error('Invalid Core response'))
            return
          }
          resolve({ status: res.statusCode ?? 0, contentType: res.headers['content-type'] ?? '',
            body: Buffer.concat(chunks).toString('utf8') })
        })
      })
      req.on('error', reject)
      req.end(body)
    })
  }

  const queries = new CoreBridgeClient({ CORE_BRIDGE_URL: bridgeUrl }, {
    post: (url, body, signal) => send(url, signal, body),
  })
  function sessionQueries(authorization: string, requestId: string, privateWorkspace = config.environment === "production") {
      if (typeof authorization !== 'string' || typeof requestId !== 'string' || !/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(authorization) ||
          authorization.length > 8199 || !/^[\x21-\x7e]{1,128}$/.test(requestId)) {
        throw new Error('Invalid session binding')
      }
      const headers = Object.freeze({ Authorization: authorization, 'X-Request-ID': requestId })
      return new CoreBridgeClient({ CORE_BRIDGE_URL: bridgeUrl }, {
        post: (url, body, signal) => send(privateWorkspace
          ? url.replace(/\/workspace\/resolve$/, '/workspace/query') : url, signal, body, headers),
      })
  }
  return {
    queries,
    sessionQueries,
    canonicalIdentity: new CoreCanonicalIdentityResolver(bridgeUrl, {
      post: (url, headers, signal) => send(url, signal, undefined, headers),
    }),
    async admitProof(request: ExecutionRequestWire, session: CoreExecutionSession,
                     proof: CoreConsumerProofTransport): Promise<CoreAdmissionReceipt | undefined> {
      try {
        if (request.solicitud?.referencia !== session.requestId ||
            !/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(session.authorization) ||
            session.authorization.length > 8199 || !ref(session.requestId) ||
            typeof proof.body !== 'string' || Buffer.byteLength(proof.body)>1048576 ||
            !/^[A-Za-z0-9_-]{43}$/.test(proof.nonce) || !/^[1-9][0-9]{0,11}$/.test(proof.issuedAt) ||
            !/^[A-Za-z0-9_-]{86}$/.test(proof.signature)) return undefined
        const envelope=JSON.parse(proof.body)
        if (envelope.requestId!==session.requestId ||
            !isDeepStrictEqual(envelope.operation?.request?.payload,request)) return undefined
        const response=await send(endpoint.origin + '/internal/v1/consumer/admission',
          AbortSignal.timeout(Math.min(config.timeout, 10000)),proof.body,{
            Authorization:session.authorization,'X-Request-ID':session.requestId,
            'X-Consumer-Nonce':proof.nonce,'X-Consumer-Issued-At':proof.issuedAt,'X-Consumer-Proof':proof.signature,
          })
        if (response.status!==200 || response.contentType.split(';')[0]!=='application/json') return undefined
        const receipt=JSON.parse(response.body) as CoreAdmissionReceipt
        if (receipt.status!=='admitted' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(receipt.admissionReference) ||
            ![receipt.policyReference,receipt.organizationReference,receipt.workspaceReference,receipt.licenseReference,
              receipt.sessionReference,receipt.tenantReference].every(ref) ||
            !(Date.parse(receipt.expiresAt)>Date.now()) || !(Date.parse(receipt.issuedAt)<=Date.now()+5000) ||
            receipt.requestId!==session.requestId || receipt.principalReference!==request.referencia_identidad ||
            receipt.consumerId!==request.referencia_consumidor || receipt.capabilityReference!==request.capacidad ||
            receipt.credentialReference!==envelope.credentialReference || receipt.nonce!==proof.nonce ||
            receipt.bodyDigest!==digest(proof.body) || receipt.authorizationDigest!==digest(session.authorization) ||
            receipt.signatureDigest!==digest(proof.signature)) return undefined
        return Object.freeze(receipt)
      } catch { return undefined }
    },
    async ready() {
      try {
        const response = await send(endpoint.origin + '/health/ready',
          AbortSignal.timeout(Math.min(config.timeout, 5000)))
        return response.status === 200 && response.contentType.split(';')[0] === 'application/json'
          && validReadiness(JSON.parse(response.body), config.environment === 'production')
      } catch { return false }
    },
    async verifyEvidence(result: ExecutionResultWire, authorization: string, requestId: string) {
      // Never fall back to the unbound service query when session proof is missing.
      try {
        const scoped = sessionQueries(authorization, requestId)
        if (!result.constancias.length) return false
        const identifiers = new Set<string>()
        const deadline = Date.now() + Math.min(config.timeout, 30000)
        for (const { evidencia } of result.constancias) {
          if (!evidencia || evidencia.referencia !== result.referencia_ejecucion ||
              identifiers.has(evidencia.identificador)) return false
          identifiers.add(evidencia.identificador)
          const started = Date.now()
          const lookup = await confirmEvidence(id => scoped.getEvidence(id), evidencia.identificador, deadline)
          if (lookup.status !== 'FOUND' || !isDeepStrictEqual(lookup.response.evidence, evidencia)) {
            const reason = lookup.status === 'UNAVAILABLE' && lookup.reason === 'bridge_timeout'
              ? 'timeout' : lookup.status === 'FOUND' ? 'mismatch' : 'unavailable'
            console.warn(JSON.stringify({event: 'evidence_unconfirmed', reason, ordinal: identifiers.size,
              correlation: createHash('sha256').update(requestId).digest('hex'), elapsedMs: Date.now() - started}))
            return false
          }
        }
        return true
      } catch { return false }
    },
  }
}

export const requiredAuthorities = ['identity','authentication','session','organization','tenant','workspace',
  'capability','license','entitlement','authorization','consumer_registry','consumer_trust','evidence'] as const

export function validReadiness(report: {status?: string, contract?: string, authorities?: unknown}, strict: boolean) {
  const names = report?.authorities
  return report?.status === 'ready' && (!strict || (report.contract === 'governed-admission/v1'
    && Array.isArray(names) && names.length === requiredAuthorities.length
    && requiredAuthorities.every(name => names.includes(name))))
}
