import type { ContextEnvelope } from 'punto-cero-runtime-contracts'

export class ContextTransformer {
  transform<TSystemContext, TCapabilityContext = unknown>(
    envelope: ContextEnvelope<TSystemContext, TCapabilityContext>,
  ): ContextEnvelope<TSystemContext, TCapabilityContext> {
    return envelope
  }
}
