import { randomUUID } from 'node:crypto'
import type {
  CapabilityResolution,
  ConsumerResolution,
  ContextEnvelope,
  LicenseResolution,
  RuntimeResponse,
  WorkspaceResolution,
} from 'punto-cero-runtime-contracts'
import type {
  RuntimeApplicationOperation,
  RuntimeApplicationResult,
} from '../di/RuntimeApplicationDependencies'
import type { ConsumerRuntimeEntryPort } from '../ports/ConsumerRuntimeEntryPort'
import type {
  RuntimeContextAdmissionPort,
  RuntimeContextInput,
} from '../ports/RuntimeContextAdmissionPort'
import type {
  ConsumerIntegrationRequest,
  ConsumerIntegrationResponse,
  ConsumerInitialContext,
  ConsumerRuntimeContextResolutionRequest,
  ConsumerRuntimeWorkspaceResolutionRequest,
  ConsumerRuntimeLicenseResolutionRequest,
  ConsumerRuntimeCapabilityResolutionRequest,
} from '../ports/ConsumerRuntimeEntryPort'
import type { RuntimeApplication } from './RuntimeApplication'
import type { RuntimeExecutionDispatcher } from '../orchestration/RuntimeExecutionDispatcher'
import type { RuntimeExecutionRequest } from '../orchestration/RuntimeExecutionRequest'

type SystemContextShape = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
}

type ConsumerContextData<TSystemContext, TCapabilityContext> = {
  resolution: ConsumerResolution
  context: ContextEnvelope<TSystemContext, TCapabilityContext>
}

type WorkspaceContextData<TWorkspaceContext> = {
  resolution: WorkspaceResolution
  workspaceContext: TWorkspaceContext | undefined
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isConsumerContextData<TSystemContext, TCapabilityContext>(
  value: unknown,
): value is ConsumerContextData<TSystemContext, TCapabilityContext> {
  return isObject(value) && 'resolution' in value && 'context' in value
}

function isWorkspaceContextData<TWorkspaceContext>(
  value: unknown,
): value is WorkspaceContextData<TWorkspaceContext> {
  return isObject(value) && 'resolution' in value && 'workspaceContext' in value
}

function isLicenseResolution(value: unknown): value is LicenseResolution {
  return isObject(value)
    && typeof value.licenseId === 'string'
    && typeof value.active === 'boolean'
}

function isCapabilityResolutionArray(value: unknown): value is CapabilityResolution[] {
  return Array.isArray(value) && value.every((item) =>
    isObject(item)
    && typeof item.capabilityId === 'string'
    && typeof item.enabled === 'boolean'
  )
}

export class ConsumerRuntimeEntryAdapter<
  TWorkspaceContext,
  TSystemContext extends SystemContextShape,
  TCapabilityContext = unknown,
  TInitialContext extends ConsumerInitialContext = ConsumerInitialContext,
> implements ConsumerRuntimeEntryPort<
  TWorkspaceContext,
  TSystemContext,
  TCapabilityContext,
  TInitialContext
> {
  constructor(
    private readonly application: RuntimeApplication<
      TWorkspaceContext,
      TSystemContext,
      TCapabilityContext
    >,
    private readonly admission?: RuntimeContextAdmissionPort<
      TSystemContext,
      TCapabilityContext
    >,
    private readonly dispatcher?: RuntimeExecutionDispatcher<
      TWorkspaceContext,
      TSystemContext,
      TCapabilityContext
    >,
  ) {
    if (this.admission === undefined || this.dispatcher === undefined) {
      throw new Error('Runtime Consumer Entry requires Admission and Dispatcher')
    }
  }

  initialize(): void {
    this.application.initialize()
  }

  shutdown(): void {
    this.application.shutdown()
  }

  async execute(
    request: ConsumerIntegrationRequest<RuntimeApplicationOperation, TInitialContext>,
  ): Promise<ConsumerIntegrationResponse<
    RuntimeApplicationResult<TWorkspaceContext, TSystemContext, TCapabilityContext>,
    TInitialContext
  >> {
    const response = await this.executeAdmitted(
      request.operation,
      request.consumerId,
      request.initialContext,
    )

    return {
      requestId: request.requestId,
      consumerId: request.consumerId,
      initialContext: request.initialContext,
      response,
    }
  }

  resolveConsumerContext(
    request: ConsumerRuntimeContextResolutionRequest,
  ): Promise<RuntimeResponse<ConsumerContextData<
    TSystemContext,
    TCapabilityContext
  > | null>> {
    return this.resolve(
      { kind: 'consumer-context', request },
      isConsumerContextData<TSystemContext, TCapabilityContext>,
    )
  }

  resolveWorkspaceContext(
    request: ConsumerRuntimeWorkspaceResolutionRequest,
  ): Promise<RuntimeResponse<WorkspaceContextData<TWorkspaceContext> | null>> {
    return this.resolve(
      { kind: 'workspace-context', request },
      isWorkspaceContextData<TWorkspaceContext>,
    )
  }

  resolveLicenseContext(
    request: ConsumerRuntimeLicenseResolutionRequest,
  ): Promise<RuntimeResponse<LicenseResolution | null>> {
    return this.resolve(
      { kind: 'license-context', request },
      isLicenseResolution,
    )
  }

  resolveCapabilities(
    request: ConsumerRuntimeCapabilityResolutionRequest,
  ): Promise<RuntimeResponse<CapabilityResolution[] | null>> {
    return this.resolve(
      { kind: 'capabilities', request },
      isCapabilityResolutionArray,
    )
  }

  private async resolve<TData>(
    operation: RuntimeApplicationOperation,
    isExpectedData: (value: unknown) => value is TData,
  ): Promise<RuntimeResponse<TData | null>> {
    const consumerId = requestConsumerId(operation)
    if (consumerId === undefined) {
      return {
        success: false,
        data: null,
        error: 'A consumer identity is required for Runtime Context Admission',
        timestamp: new Date().toISOString(),
      }
    }

    const response = await this.executeAdmitted(operation, consumerId, {})
    if (!('success' in response)) {
      throw new Error(`Unexpected Core execution result for Runtime operation '${operation.kind}'`)
    }
    const data = response.data

    if (data !== null && !isExpectedData(data)) {
      throw new Error(`Unexpected result for Runtime operation '${operation.kind}'`)
    }

    return {
      success: response.success,
      data,
      timestamp: response.timestamp,
      ...(response.error === undefined ? {} : { error: response.error }),
    }
  }

  private async executeAdmitted(
    operation: RuntimeApplicationOperation,
    consumerId: string,
    initialContext: RuntimeContextInput,
  ): Promise<RuntimeApplicationResult<
    TWorkspaceContext,
    TSystemContext,
    TCapabilityContext
  >> {
    if (this.admission === undefined || this.dispatcher === undefined) {
      return {
        success: false,
        data: null,
        error: 'Runtime Context Admission is not configured',
        timestamp: new Date().toISOString(),
      }
    }

    const executionRequestId = randomUUID()
    const admission = await this.admission.admitContext({
      requestId: executionRequestId,
      consumerId,
      initialContext,
      operation,
    })

    if (admission.status !== 'admitted') {
      return {
        success: false,
        data: null,
        error: admission.reason,
        timestamp: new Date().toISOString(),
      }
    }

    const executionRequest: RuntimeExecutionRequest<
      TSystemContext,
      TCapabilityContext
    > = {
      operation,
      contextEnvelope: admission.contextEnvelope,
      requestId: executionRequestId,
    }
    return this.dispatcher.dispatch(executionRequest)
  }
}

function requestConsumerId(
  operation: RuntimeApplicationOperation,
): string | undefined {
  if (operation.kind === 'consumer-context') {
    return operation.request.consumerId ?? operation.request.payload.consumerId
  }
  return operation.request.consumerId
}
