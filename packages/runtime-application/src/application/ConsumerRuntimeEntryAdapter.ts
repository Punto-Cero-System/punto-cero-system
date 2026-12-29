import { randomUUID } from 'node:crypto'
import type {
  CapabilityResolution,
  ConsumerIntegrationMetadata,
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
  RuntimeContextAdmissionRequest,
  RuntimeContextInput,
} from '../ports/RuntimeContextAdmissionPort'
import {
  ConsumerTrustValidationError,
  type ConsumerTrustValidationPort,
} from '../ports/ConsumerTrustValidationPort'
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
import type { AuthorityOrchestratorPort } from '../ports/AuthorityOrchestratorPort'
import type { ExecutionRequestWire } from '../ports/CoreExecutionPort'
import { createAuthorityExecutionContext } from '../orchestration/AuthorityExecutionContext'
import { validateCapabilityBinding } from '../orchestration/CapabilityBindingValidator'
import { RuntimeStateMachine } from '../orchestration/RuntimeStateMachine'
import { ContextEnvelopeValidator } from '../validation/ContextEnvelopeValidator'
import type { RuntimePersistencePort } from '../ports/RuntimePersistencePort'
import { RuntimePersistenceSession } from '../orchestration/RuntimePersistenceSession'
import { bindPersistenceEvidence, unbindPersistenceEvidence } from '../orchestration/RuntimePersistenceEvidence'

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

const admittedOperations = new WeakMap<RuntimeApplicationOperation, {
  phase: 'application' | 'orchestrator'
  state: RuntimeStateMachine
}>()
const admittedCoreRequests = new WeakSet<ExecutionRequestWire>()
const configuredPersistence = new WeakMap<object, RuntimePersistencePort>()

export function configureEntryPersistence(entry: object, persistence: RuntimePersistencePort): void {
  configuredPersistence.set(entry, persistence)
}

export function forwardAdmittedOperation(operation: RuntimeApplicationOperation): boolean {
  const admission = admittedOperations.get(operation)
  if (admission?.phase !== 'application') {
    return false
  }
  admission.phase = 'orchestrator'
  return true
}

export function consumeAdmittedOperation(operation: RuntimeApplicationOperation): RuntimeStateMachine | undefined {
  const admission = admittedOperations.get(operation)
  if (admission?.phase !== 'orchestrator') {
    return undefined
  }
  admittedOperations.delete(operation)
  return admission.state
}

export async function prepareAdmittedCoreExecution(
  operation: RuntimeApplicationOperation,
  state: RuntimeStateMachine,
): Promise<void> {
  if (operation.kind === 'core-execution') {
    await state.requestCoreExecution(operation)
    admittedCoreRequests.add(operation.request.payload)
  }
}

export function consumeAdmittedCoreExecution(request: ExecutionRequestWire): boolean {
  return admittedCoreRequests.delete(request)
}

export function revokeAdmittedCoreExecution(request: ExecutionRequestWire): void {
  admittedCoreRequests.delete(request)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function hasOnlyKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).every((key) => keys.includes(key))
}

function isConsumerIntegrationMetadata(
  value: unknown,
): value is ConsumerIntegrationMetadata {
  if (
    !isRecord(value)
    || !hasOnlyKeys(value, ['integrationVersion', 'source', 'correlationReference'])
    || !isNonEmptyString(value.integrationVersion)
  ) {
    return false
  }

  return (value.source === undefined || isNonEmptyString(value.source))
    && (
      value.correlationReference === undefined
      || isNonEmptyString(value.correlationReference)
    )
}

function isRuntimeContextInput(value: unknown): value is RuntimeContextInput {
  if (
    !isRecord(value)
    || !hasOnlyKeys(value, [
      'identityId',
      'tenantId',
      'workspaceId',
      'licenseId',
      'requestedCapabilityIds',
      'metadata',
    ])
  ) {
    return false
  }

  const references = ['identityId', 'tenantId', 'workspaceId', 'licenseId']
  if (!references.every((key) =>
    value[key] === undefined || isNonEmptyString(value[key])
  )) {
    return false
  }

  if (
    value.requestedCapabilityIds !== undefined
    && (
      !Array.isArray(value.requestedCapabilityIds)
      || !value.requestedCapabilityIds.every(isNonEmptyString)
    )
  ) {
    return false
  }

  return value.metadata === undefined || isRecord(value.metadata)
}

function isRuntimeApplicationOperation(
  value: unknown,
): value is RuntimeApplicationOperation {
  if (
    !isRecord(value)
    || !isRecord(value.request)
    || !isNonEmptyString(value.request.requestId)
    || !isNonEmptyString(value.request.timestamp)
    || !isRecord(value.request.payload)
    || (
      value.request.consumerId !== undefined
      && !isNonEmptyString(value.request.consumerId)
    )
  ) {
    return false
  }

  const payload = value.request.payload
  switch (value.kind) {
    case 'consumer-context':
      return isNonEmptyString(payload.consumerId)
    case 'workspace-context':
      return isNonEmptyString(payload.workspaceId)
    case 'capabilities':
      return Array.isArray(payload.capabilityIds)
        && payload.capabilityIds.every(isNonEmptyString)
    case 'license-context':
      return isNonEmptyString(payload.licenseId)
    case 'provisioning':
      return isNonEmptyString(payload.consumerId)
        && isNonEmptyString(payload.environment)
    case 'authorization':
      return isRecord(payload.context)
        && isNonEmptyString(payload.context.contextId)
        && isNonEmptyString(payload.context.identityId)
        && isNonEmptyString(payload.context.tenantId)
        && isNonEmptyString(payload.capability)
        && isNonEmptyString(payload.resource)
    case 'core-execution':
      return true
    default:
      return false
  }
}

export function isConsumerIntegrationRequest(
  value: unknown,
): value is ConsumerIntegrationRequest<
  RuntimeApplicationOperation,
  ConsumerInitialContext
> {
  if (
    !isRecord(value)
    || !hasOnlyKeys(value, [
      'requestId',
      'consumerId',
      'principalReference',
      'credentialReference',
      'identityReference',
      'contextReference',
      'integrationMetadata',
      'initialContext',
      'operation',
    ])
    || !isNonEmptyString(value.requestId)
    || !isNonEmptyString(value.consumerId)
    || !isNonEmptyString(value.principalReference)
    || !isNonEmptyString(value.credentialReference)
    || (
      value.identityReference !== undefined
      && !isNonEmptyString(value.identityReference)
    )
    || (
      value.contextReference !== undefined
      && !isNonEmptyString(value.contextReference)
    )
  ) {
    return false
  }

  return isConsumerIntegrationMetadata(value.integrationMetadata)
    && isRuntimeContextInput(value.initialContext)
    && isRuntimeApplicationOperation(value.operation)
}

function isConsumerContextData<TSystemContext, TCapabilityContext>(
  value: unknown,
): value is ConsumerContextData<TSystemContext, TCapabilityContext> {
  return isRecord(value) && 'resolution' in value && 'context' in value
}

function isWorkspaceContextData<TWorkspaceContext>(
  value: unknown,
): value is WorkspaceContextData<TWorkspaceContext> {
  return isRecord(value) && 'resolution' in value && 'workspaceContext' in value
}

function isLicenseResolution(value: unknown): value is LicenseResolution {
  return isRecord(value)
    && typeof value.licenseId === 'string'
    && typeof value.active === 'boolean'
}

function isCapabilityResolutionArray(value: unknown): value is CapabilityResolution[] {
  return Array.isArray(value) && value.every((item) =>
    isRecord(item)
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
    _trustValidation?: ConsumerTrustValidationPort,
    private readonly authorityOrchestrator?: AuthorityOrchestratorPort,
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
    if (!isConsumerIntegrationRequest(request)) {
      throw new TypeError('Invalid consumer integration request')
    }
    const persistence = new RuntimePersistenceSession(configuredPersistence.get(this))
    const state = new RuntimeStateMachine((from, to) => persistence.transition(from, to))
    await state.receiveContext(request.initialContext)

    if (request.operation.kind === 'authorization') {
      throw new ConsumerTrustValidationError(
        'unavailable',
        'Trusted authorization context is unavailable',
      )
    }

    if (this.authorityOrchestrator === undefined) {
      throw new ConsumerTrustValidationError(
        'unavailable',
        'Authority Orchestrator is not configured',
      )
    }

    const authorityContext = createAuthorityExecutionContext(request)
    bindPersistenceEvidence(authorityContext, persistence)
    let authorityResult
    try {
      authorityResult = await this.authorityOrchestrator.execute(authorityContext)
    } finally {
      unbindPersistenceEvidence(authorityContext)
    }
    if (authorityResult.status !== 'resolved') {
      throw new ConsumerTrustValidationError(
        authorityResult.status === 'unavailable' ? 'unavailable' : 'rejected',
        authorityResult.reason,
      )
    }
    await state.resolveAuthorities(authorityResult, authorityContext)
    const authorityPrincipal = authorityResult.context.consumerPrincipal
    if (authorityPrincipal === undefined) {
      throw new ConsumerTrustValidationError(
        'unavailable',
        'Authority Orchestrator returned an incomplete context',
      )
    }
    if (request.operation.kind === 'core-execution') {
      const binding = validateCapabilityBinding(
        request.operation,
        authorityResult.context.capabilityResolutions,
      )
      if (binding !== 'accepted') {
        throw new ConsumerTrustValidationError(
          binding,
          binding === 'rejected'
            ? 'operation_capability_mismatch'
            : 'operation_capability_unavailable',
        )
      }
    }

    const identityResolution = authorityResult.context.globalIdentityResolution
    const resolvedIdentityReference = identityResolution?.resolved === true
      ? identityResolution.globalIdentityReference
      : undefined
    const response = await this.#executeAdmitted(
      bindOperationToConsumer(
        request.operation,
        authorityPrincipal.consumerId,
        resolvedIdentityReference,
      ),
      authorityPrincipal.consumerId,
      {},
      {
        verifiedPrincipal: authorityPrincipal,
        integrationMetadata: request.integrationMetadata,
        authorityExecutionContext: authorityResult.context,
      },
      true,
      state,
      persistence,
    )

    return {
      requestId: request.requestId,
      consumerId: authorityPrincipal.consumerId,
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

    const response = await this.#executeAdmitted(operation, consumerId, {})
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

  async #executeAdmitted(
    operation: RuntimeApplicationOperation,
    consumerId: string,
    initialContext: RuntimeContextInput,
    integrationContext?: Pick<
      RuntimeContextAdmissionRequest,
      | 'principalReference'
      | 'identityReference'
      | 'contextReference'
      | 'verifiedPrincipal'
      | 'integrationMetadata'
      | 'authorityExecutionContext'
    >,
    authorityPipelineCompleted = false,
    state?: RuntimeStateMachine,
    persistence?: RuntimePersistenceSession,
  ): Promise<RuntimeApplicationResult<
    TWorkspaceContext,
    TSystemContext,
    TCapabilityContext
  >> {
    if (!authorityPipelineCompleted || state === undefined || persistence === undefined) {
      throw new ConsumerTrustValidationError(
        'unavailable',
        'Runtime Admission requires a completed consumer Authority pipeline',
      )
    }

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
      ...integrationContext,
    })

    if (admission.status !== 'admitted') {
      return {
        success: false,
        data: null,
        error: admission.reason,
        timestamp: new Date().toISOString(),
      }
    }
    await state.validateAdmission(admission)
    const envelopeValidation = new ContextEnvelopeValidator().validate(
      admission.contextEnvelope,
      consumerId,
      integrationContext?.authorityExecutionContext,
    )
    if (!envelopeValidation.valid) {
      return {
        success: false,
        data: null,
        error: envelopeValidation.reason,
        timestamp: new Date().toISOString(),
      }
    }
    await persistence.start(consumerId, operation.kind)
    await state.allowExecution(envelopeValidation)

    const executionRequest: RuntimeExecutionRequest<
      TSystemContext,
      TCapabilityContext
    > = {
      operation,
      contextEnvelope: admission.contextEnvelope,
      requestId: executionRequestId,
    }
    admittedOperations.set(operation, { phase: 'application', state })
    try {
      const result = await this.dispatcher.dispatch(executionRequest)
      if ('kind' in result && result.kind === 'core-execution' && result.execution.constancias?.length) {
        await persistence.storeCoreReferences(result.execution)
      }
      return result
    } finally {
      admittedOperations.delete(operation)
    }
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

function bindOperationToConsumer(
  operation: RuntimeApplicationOperation,
  consumerId: string,
  resolvedIdentityReference?: string,
): RuntimeApplicationOperation {
  switch (operation.kind) {
    case 'consumer-context':
      return {
        ...operation,
        request: {
          ...operation.request,
          consumerId,
          payload: { ...operation.request.payload, consumerId },
        },
      }
    case 'provisioning':
      return {
        ...operation,
        request: {
          ...operation.request,
          consumerId,
          payload: { ...operation.request.payload, consumerId },
        },
      }
    case 'authorization':
      return {
        ...operation,
        request: {
          ...operation.request,
          consumerId,
          payload: {
            ...operation.request.payload,
            context: {
              ...operation.request.payload.context,
              consumerId,
            },
          },
        },
      }
    case 'workspace-context':
      return {
        ...operation,
        request: { ...operation.request, consumerId },
      }
    case 'capabilities':
      return {
        ...operation,
        request: { ...operation.request, consumerId },
      }
    case 'license-context':
      return {
        ...operation,
        request: { ...operation.request, consumerId },
      }
    case 'core-execution':
      return {
        ...operation,
        request: {
          ...operation.request,
          consumerId,
          payload: {
            ...operation.request.payload,
            referencia_consumidor: consumerId,
            referencia_identidad: resolvedIdentityReference ?? null,
          },
        },
      }
    default: {
      const exhaustive: never = operation
      return exhaustive
    }
  }
}
