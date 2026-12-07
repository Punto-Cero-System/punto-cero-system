import type {
  RuntimeApplicationOperation,
  RuntimeApplicationResult,
} from '../di/RuntimeApplicationDependencies'
import type { RuntimeOrchestrator } from '../orchestration/RuntimeOrchestrator'
import { forwardAdmittedOperation } from './ConsumerRuntimeEntryAdapter'
import { ConsumerTrustValidationError } from '../ports/ConsumerTrustValidationPort'

type SystemContextShape = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
}

type LifecycleState = 'created' | 'initialized' | 'shutdown'

export class RuntimeApplication<
  TWorkspaceContext,
  TSystemContext extends SystemContextShape,
  TCapabilityContext = unknown,
> {
  private lifecycleState: LifecycleState = 'created'

  constructor(
    readonly orchestrator: RuntimeOrchestrator<
      TWorkspaceContext,
      TSystemContext,
      TCapabilityContext
    >,
  ) {}

  initialize(): void {
    if (this.lifecycleState === 'shutdown') {
      throw new Error('Runtime Application cannot be initialized after shutdown')
    }

    this.lifecycleState = 'initialized'
  }

  execute(
    operation: RuntimeApplicationOperation,
  ): Promise<RuntimeApplicationResult<TWorkspaceContext, TSystemContext, TCapabilityContext>> {
    if (this.lifecycleState !== 'initialized') {
      throw new Error('Runtime Application must be initialized before execution')
    }

    if (!forwardAdmittedOperation(operation)) {
      throw new ConsumerTrustValidationError('unavailable', 'Runtime execution was not admitted')
    }

    return this.orchestrator.execute(operation)
  }

  shutdown(): void {
    this.lifecycleState = 'shutdown'
  }
}
