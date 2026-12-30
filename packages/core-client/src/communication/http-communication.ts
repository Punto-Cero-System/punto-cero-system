import { CoreCommunicationModeError, CoreClientExecutionError } from '../errors'
import { CoreHttpExecutionClient } from '../http'
import type { CoreClientConfig, CoreExecutionSession, CoreConsumerProofTransport, ExecutionRequestWire, ExecutionResultWire, Request, Response } from '../types'
import type { CommunicationInterface } from './interface'

export class CoreHttpCommunication implements CommunicationInterface {
  private initialized = false
  private closed = false

  constructor(private readonly executionClient: CoreHttpExecutionClient) {}

  async initialize(): Promise<void> {
    if (this.closed) {
      throw new CoreClientExecutionError(
        'Cannot initialize a closed HTTP communication',
        'NOT_CONNECTED',
      )
    }
    await this.executionClient.checkLiveness()
    this.initialized = true
  }

  async send<T>(_request: Request): Promise<Response<T>> {
    throw new CoreCommunicationModeError(
      'The HTTP Core transport accepts ExecutionRequestWire; generic Request mapping is undefined',
    )
  }

  async executeCore(request: ExecutionRequestWire, session?: CoreExecutionSession, proof?: CoreConsumerProofTransport): Promise<ExecutionResultWire> {
    if (this.closed || !this.initialized) {
      throw new CoreClientExecutionError(
        'HTTP Core communication has not been initialized',
        'NOT_CONNECTED',
      )
    }
    return this.executionClient.execute(request, session, proof)
  }

  async close(): Promise<void> {
    this.closed = true
    this.initialized = false
  }
}

export function createCoreHttpCommunication(
  config: CoreClientConfig,
): CoreHttpCommunication {
  return new CoreHttpCommunication(new CoreHttpExecutionClient(config))
}
