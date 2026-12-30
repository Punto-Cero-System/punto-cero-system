import { AsyncLocalStorage } from 'node:async_hooks'
import type { CoreExecutionSession, ExecutionRequestWire } from 'punto-cero-core-client'
import type { createOneSessionResolution } from './one-session-resolution'

type Resolver = ReturnType<typeof createOneSessionResolution>
type Binding = CoreExecutionSession & {
  readonly principalReference: string
  readonly consumerReference: string
  readonly sessionReference: string
  active: boolean
}
const requestSession = new AsyncLocalStorage<Binding>()

/** Session verification does not replace consumer trust, admission or Core policy. */
export async function withVerifiedExecutionSession<T>(
  resolve: Resolver, authorization: string, requestId: string,
  principalReference: string, consumerReference: string, run: () => Promise<T>,
): Promise<{ status: 'verified', value: T } | { status: 'rejected' | 'unavailable' }> {
  if (typeof authorization !== 'string' || authorization.length > 8199 ||
      !/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(authorization) ||
      typeof requestId !== 'string' || !/^[\x21-\x7e]{1,128}$/.test(requestId)) return { status: 'rejected' }
  let session: Awaited<ReturnType<Resolver>>
  try { session = await resolve(authorization, requestId) }
  catch { return { status: 'unavailable' } }
  if (session.status !== 'verified') return { status: session.status }
  if (session.principalReference !== principalReference) return { status: 'rejected' }
  const binding: Binding = {
    authorization, requestId, principalReference: session.principalReference,
    sessionReference: session.sessionReference, consumerReference, active: true,
  }
  try {
    return { status: 'verified', value: await requestSession.run(binding, run) }
  } finally { binding.active = false }
}

/** Called only after existing single-use admission has been consumed by the adapter. */
export function requireExecutionSession(request: ExecutionRequestWire): CoreExecutionSession {
  const binding = requestSession.getStore()
  if (!binding?.active || request.solicitud?.referencia !== binding.requestId ||
      request.referencia_identidad !== binding.principalReference ||
      request.referencia_consumidor !== binding.consumerReference) {
    throw new Error('Execution session unavailable or mismatched')
  }
  return Object.freeze({ authorization: binding.authorization, requestId: binding.requestId })
}

export function currentSessionReference(): string {
  const binding = requestSession.getStore()
  if (!binding?.active) throw new Error('Execution session unavailable')
  return binding.sessionReference
}
