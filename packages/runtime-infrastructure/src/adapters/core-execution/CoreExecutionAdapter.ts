import type {
  CoreClient,
  ExecutionRequestWire,
  ExecutionResultWire,
} from 'punto-cero-core-client'

export interface CoreExecutionPort {
  execute(request: ExecutionRequestWire): Promise<ExecutionResultWire>
}

export class CoreExecutionInfrastructureError extends Error {
  readonly code = 'CORE_EXECUTION_UNAVAILABLE' as const

  constructor() {
    super('Core Client does not support official Core execution')
    this.name = 'CoreExecutionInfrastructureError'
  }
}

export class CoreExecutionAdapter implements CoreExecutionPort {
  constructor(private readonly client: Pick<CoreClient, 'executeCore'>) {}

  execute(request: ExecutionRequestWire): Promise<ExecutionResultWire> {
    const executeCore = this.client.executeCore
    if (executeCore === undefined) {
      throw new CoreExecutionInfrastructureError()
    }

    return executeCore.call(this.client, request)
  }
}
