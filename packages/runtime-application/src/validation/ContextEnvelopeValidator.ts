import type { AuthorityExecutionContext } from '../orchestration/AuthorityExecutionContext'

export type ContextEnvelopeValidationResult =
  | { readonly valid: true }
  | { readonly valid: false; readonly reason: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export class ContextEnvelopeValidator {
  validate(
    envelope: unknown,
    consumerId: string,
    context: AuthorityExecutionContext | undefined,
  ): ContextEnvelopeValidationResult {
    if (!isRecord(envelope) || !isRecord(envelope.systemContext)) {
      return { valid: false, reason: 'Admitted Runtime Context envelope is incomplete' }
    }

    const systemContext = envelope.systemContext
    if (!['identity', 'organization', 'workspace', 'license'].every(
      (key) => Object.prototype.hasOwnProperty.call(systemContext, key)
        && systemContext[key] !== undefined
        && systemContext[key] !== null,
    )) {
      return { valid: false, reason: 'Admitted Runtime Context envelope is incomplete' }
    }

    const principal = context?.consumerPrincipal
    const identity = context?.globalIdentityResolution
    if (
      principal === undefined
      || identity?.resolved !== true
      || principal.consumerId !== consumerId
      || identity.consumerId !== consumerId
    ) {
      return { valid: false, reason: 'Authority identity is inconsistent with the admitted consumer' }
    }

    return { valid: true }
  }
}
