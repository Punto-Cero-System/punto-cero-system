import type { ContextEnvelope } from 'punto-cero-runtime-contracts'
import type { RuntimeApplicationOperation } from '../di/RuntimeApplicationDependencies'

type RuntimeSystemContext = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
}

export interface RuntimeExecutionRequest<
  TSystemContext extends RuntimeSystemContext,
  TCapabilityContext = unknown,
> {
  readonly operation: RuntimeApplicationOperation
  readonly contextEnvelope: ContextEnvelope<TSystemContext, TCapabilityContext>
  readonly requestId: string
}
