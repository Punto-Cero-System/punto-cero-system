import { AsyncLocalStorage } from 'node:async_hooks'
import { isDeepStrictEqual } from 'node:util'
import type { CoreConsumerProofTransport, CoreExecutionSession, ExecutionRequestWire } from 'punto-cero-core-client'
import {
  ConsumerTrustValidationError,
  type ConsumerTrustValidationPort,
  type ConsumerTrustValidationRequest,
} from 'punto-cero-runtime-application'
type VerifiedConsumerPrincipal = Awaited<ReturnType<ConsumerTrustValidationPort['validate']>>
import { sha256, type ConsumerProofAuthority, type ConsumerProofInput } from './consumer-proof'

interface Binding {
  active: boolean
  readonly requestId: string
  readonly credentialReference: string
  readonly principal: VerifiedConsumerPrincipal
  readonly expiresAt: number
  readonly transport?: CoreConsumerProofTransport
  readonly authorizationDigest: string
}
const proofContext = new AsyncLocalStorage<Binding>()

function current(request: ConsumerTrustValidationRequest): VerifiedConsumerPrincipal | undefined {
  const binding = proofContext.getStore()
  if (!binding?.active || Date.now() >= binding.expiresAt || request.requestId !== binding.requestId ||
      request.credentialReference !== binding.credentialReference) return undefined
  return { ...binding.principal, scopes: [...binding.principal.scopes],
    capabilities: [...binding.principal.capabilities] }
}

export class RequestConsumerTrustAuthority {
  async validate(request: ConsumerTrustValidationRequest) {
    const resolution = current(request)
    return resolution ? { status: 'resolved' as const, resolution } :
      { status: 'unavailable' as const, reason: 'authority-unavailable' as const }
  }
}

export class RequestConsumerTrustValidator implements ConsumerTrustValidationPort {
  async validate(request: ConsumerTrustValidationRequest): Promise<VerifiedConsumerPrincipal> {
    const principal = current(request)
    if (!principal) throw new ConsumerTrustValidationError('unavailable', 'Consumer proof is unavailable')
    return principal
  }
}

/** A successful proof receipt is available only during this request's
 * existing authority pipeline; no admission or policy gate is granted. */
export async function withVerifiedConsumerProof<T>(
  authority: ConsumerProofAuthority, input: ConsumerProofInput, run: () => Promise<T>, rawBody?: string,
): Promise<{ status: 'verified'; value: T } | { status: 'rejected' | 'unavailable' }> {
  input = Object.freeze({ ...input })
  if (rawBody !== undefined && sha256(rawBody) !== input.bodyDigest) return { status: 'rejected' }
  const result = await authority.verify(input)
  if (result.status !== 'verified') return { status: result.status }
  const binding: Binding = {
    active: true, requestId: input.requestId, credentialReference: input.credentialReference,
    principal: result.principal, expiresAt: result.expiresAt,
    authorizationDigest: sha256(input.authorization),
    ...(rawBody === undefined ? {} : { transport: Object.freeze({ body: rawBody, nonce: input.nonce,
      issuedAt: input.issuedAt, signature: input.signature }) }),
  }
  try {
    return { status: 'verified', value: await proofContext.run(binding, run) }
  } finally { binding.active = false }
}

/** Never reconstruct signed JSON. No legacy fallback for actual Runtime dispatch. */
export function requireCoreConsumerProof(request: ExecutionRequestWire, session: CoreExecutionSession): CoreConsumerProofTransport {
  const binding = proofContext.getStore()
  if (!binding?.active || Date.now() >= binding.expiresAt || !binding.transport ||
      session.requestId !== binding.requestId || sha256(session.authorization) !== binding.authorizationDigest ||
      request.solicitud?.referencia !== binding.requestId ||
      request.referencia_consumidor !== binding.principal.consumerId ||
      typeof request.capacidad !== 'string' || !binding.principal.capabilities.includes(request.capacidad)) {
    throw new ConsumerTrustValidationError('rejected', 'Execution proof binding mismatch')
  }
  const envelope = JSON.parse(binding.transport.body)
  if (envelope.requestId !== binding.requestId || envelope.consumerId !== binding.principal.consumerId ||
      envelope.credentialReference !== binding.credentialReference ||
      envelope.principalReference !== request.referencia_identidad ||
      envelope.operation?.kind !== 'core-execution' ||
      envelope.operation.request?.requestId !== binding.requestId ||
      envelope.operation.request?.consumerId !== binding.principal.consumerId ||
      !isDeepStrictEqual(envelope.operation.request?.payload, request)) {
    throw new ConsumerTrustValidationError('rejected', 'Signed execution envelope mismatch')
  }
  return binding.transport
}
