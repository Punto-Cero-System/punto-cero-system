import { AuthenticatedCoreTransport, CoreTransportUnavailableReason } from './AuthenticatedCoreTransport'

type BridgeOperation = 'identity' | 'consumer' | 'license' | 'capability' | 'workspace' | 'evidence'

export type CoreBridgeResult =
  | { readonly status: 'FOUND' | 'NOT_FOUND' | 'FORBIDDEN'; readonly response: Readonly<Record<string, unknown>> }
  | { readonly status: 'UNAVAILABLE'; readonly code?: never; readonly reason: string }
  | { readonly status: 'UNAVAILABLE'; readonly code: 'CORE_BRIDGE_TRANSPORT_UNAVAILABLE'; readonly reason: CoreTransportUnavailableReason }

const routes: Record<BridgeOperation, string> = {
  identity: '/internal/v1/identity/resolve',
  consumer: '/internal/v1/consumer/validate',
  license: '/internal/v1/license/evaluate',
  capability: '/internal/v1/capability/resolve',
  workspace: '/internal/v1/workspace/resolve',
  evidence: '/internal/v1/evidence/get',
}

const unavailable = (reason: string): CoreBridgeResult => ({ status: 'UNAVAILABLE', reason })

function transportUnavailable(reason: CoreTransportUnavailableReason): CoreBridgeResult {
  return { status: 'UNAVAILABLE', code: 'CORE_BRIDGE_TRANSPORT_UNAVAILABLE', reason }
}

function isTransportUnavailableReason(value: unknown): value is CoreTransportUnavailableReason {
  return value === 'missing_service_identity'
    || value === 'missing_server_verification'
    || value === 'transport_not_configured'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isReference(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function validResponse(
  operation: BridgeOperation,
  response: Record<string, unknown>,
  request: Readonly<Record<string, string>>,
): response is Record<string, unknown> & { status: 'FOUND' | 'NOT_FOUND' | 'FORBIDDEN' } {
  const status = response.status
  if (status !== 'FOUND' && status !== 'NOT_FOUND' && status !== 'FORBIDDEN') return false
  if (operation === 'evidence') {
    return isRecord(response.reference)
      && response.reference.identifier === request.identifier
      && Object.prototype.hasOwnProperty.call(response, 'evidence')
      && (status === 'FOUND' ? response.evidence !== null : response.evidence === null)
  }
  if (status === 'FORBIDDEN' || typeof response.found !== 'boolean'
    || response.found !== (status === 'FOUND')) return false
  if (!(response.state === null || typeof response.state === 'string')) return false
  if (operation === 'identity') {
    return (response.identity_reference === null || typeof response.identity_reference === 'string')
      && (response.consumer_reference === null || typeof response.consumer_reference === 'string')
      && (status !== 'FOUND' || (response.consumer_reference === request.consumer_reference
        && response.identity_reference === request.identity_reference))
  }
  if (operation === 'consumer') {
    return typeof response.consumer_reference === 'string'
      && response.consumer_reference === request.consumer_reference
  }
  if (operation === 'license') {
    return response.evaluation_date === request.evaluation_date
      && (response.evaluation_context === null || typeof response.evaluation_context === 'string')
  }
  if (operation === 'capability') {
    return (response.decision === null || typeof response.decision === 'string')
      && typeof response.capability_reference === 'string'
      && response.capability_reference === request.capability_reference
      && (response.context_reference === null || typeof response.context_reference === 'string')
  }
  const membership = response.membership
  return membership === null || (isRecord(membership)
    && typeof membership.found === 'boolean'
    && (membership.state === null || typeof membership.state === 'string')
    && (membership.relationship === null || typeof membership.relationship === 'string'))
}

export class CoreBridgeClient {
  private readonly origin: string | undefined

  // Only hosting infrastructure may inject a transport that authenticates both services.
  constructor(
    env: Readonly<Record<string, string | undefined>>,
    private readonly transport?: AuthenticatedCoreTransport,
  ) {
    const raw = env.CORE_BRIDGE_URL
    if (raw !== undefined) {
      try {
        const url = new URL(raw)
        if (url.protocol === 'https:' && url.username === '' && url.password === ''
          && url.pathname === '/' && url.search === '' && url.hash === '') {
          this.origin = url.origin
        }
      } catch {
        this.origin = undefined
      }
    }
  }

  resolveIdentity(consumerReference: string, identityReference: string): Promise<CoreBridgeResult> {
    return this.request('identity', { consumer_reference: consumerReference, identity_reference: identityReference })
  }

  validateConsumer(consumerReference: string): Promise<CoreBridgeResult> {
    return this.request('consumer', { consumer_reference: consumerReference })
  }

  evaluateLicense(licenseReference: string, evaluationDate: string, evaluationContext?: string): Promise<CoreBridgeResult> {
    return this.request('license', {
      license_reference: licenseReference,
      evaluation_date: evaluationDate,
      ...(evaluationContext === undefined ? {} : { evaluation_context: evaluationContext }),
    })
  }

  resolveCapability(capabilityReference: string, contextReference?: string): Promise<CoreBridgeResult> {
    return this.request('capability', {
      capability_reference: capabilityReference,
      ...(contextReference === undefined ? {} : { context_reference: contextReference }),
    })
  }

  resolveWorkspace(workspaceReference: string, identityReference?: string): Promise<CoreBridgeResult> {
    return this.request('workspace', {
      workspace_reference: workspaceReference,
      ...(identityReference === undefined ? {} : { identity_reference: identityReference }),
    })
  }

  getEvidence(identifier: string): Promise<CoreBridgeResult> {
    return this.request('evidence', { identifier })
  }

  private async request(operation: BridgeOperation, payload: Record<string, string>): Promise<CoreBridgeResult> {
    if (!Object.values(payload).every(isReference)) return unavailable('invalid_request')
    if (this.transport === undefined) return transportUnavailable('transport_not_configured')
    if (this.origin === undefined) return unavailable('bridge_url_unavailable')

    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort()
          reject(new Error('bridge_timeout'))
        }, 5000)
      })
      const result = await Promise.race([
        this.transport.post(this.origin + routes[operation], JSON.stringify(payload), controller.signal),
        timeout,
      ])
      if (result.status === 'CORE_BRIDGE_TRANSPORT_UNAVAILABLE') {
        return isTransportUnavailableReason(result.reason)
          ? transportUnavailable(result.reason)
          : unavailable('invalid_bridge_response')
      }
      if (result.status !== 200 || result.contentType.split(';', 1)[0].trim().toLowerCase() !== 'application/json'
        || new TextEncoder().encode(result.body).byteLength > 65536) {
        return unavailable('bridge_response_unavailable')
      }
      const response: unknown = JSON.parse(result.body)
      if (!isRecord(response)) return unavailable('invalid_bridge_response')
      if (response.status === 'UNAVAILABLE') return unavailable('core_authority_unavailable')
      if (!validResponse(operation, response, payload)) return unavailable('invalid_bridge_response')
      return { status: response.status, response }
    } catch (error) {
      return unavailable(controller.signal.aborted ? 'bridge_timeout'
        : error instanceof SyntaxError ? 'invalid_bridge_response' : 'bridge_transport_unavailable')
    } finally {
      if (timer !== undefined) clearTimeout(timer)
    }
  }
}
