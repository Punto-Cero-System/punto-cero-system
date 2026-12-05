import type { ContextEnvelope } from 'punto-cero-runtime-contracts'

export interface RuntimeRequestContext<TSystemContext, TCapabilityContext = unknown> {
  readonly requestId: string
  readonly contextEnvelope: Readonly<
    ContextEnvelope<TSystemContext, TCapabilityContext>
  >
}

export interface RuntimeRequestContextCarrier<
  TSystemContext,
  TCapabilityContext = unknown,
> {
  /** Keeps the context active until the operation completes, including async settlement. */
  run<TResult>(
    context: RuntimeRequestContext<TSystemContext, TCapabilityContext>,
    operation: () => TResult,
  ): TResult

  getCurrent(): RuntimeRequestContext<TSystemContext, TCapabilityContext> | undefined
}
