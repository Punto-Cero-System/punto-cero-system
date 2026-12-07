import { ConsumerRuntimeEntryAdapter, configureEntryPersistence } from '../application/ConsumerRuntimeEntryAdapter'
import type { ConsumerInitialContext, ConsumerRuntimeEntryPort } from '../ports/ConsumerRuntimeEntryPort'
import type { RuntimeContextAdmissionPort } from '../ports/RuntimeContextAdmissionPort'
import type { ConsumerTrustValidationPort } from '../ports/ConsumerTrustValidationPort'
import type { RuntimeApplicationDependencies } from '../di/RuntimeApplicationDependencies'
import type { RuntimePersistencePort } from '../ports/RuntimePersistencePort'
import { AsyncLocalRuntimeRequestContextCarrier } from '../context/AsyncLocalRuntimeRequestContextCarrier'
import { RuntimeExecutionDispatcher } from '../orchestration/RuntimeExecutionDispatcher'
import { AuthorityOrchestrator } from '../orchestration/AuthorityOrchestrator'
import { createRuntimeApplication } from './createRuntimeApplication'

type SystemContextShape = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
}

export function createRuntimeConsumerEntry<
  TWorkspaceContext,
  TSystemContext extends SystemContextShape,
  TCapabilityContext = unknown,
  TInitialContext extends ConsumerInitialContext = ConsumerInitialContext,
>(
  dependencies: RuntimeApplicationDependencies<
    TWorkspaceContext,
    TSystemContext,
    TCapabilityContext
  >,
  admission?: RuntimeContextAdmissionPort<TSystemContext, TCapabilityContext>,
  trustValidation?: ConsumerTrustValidationPort,
): ConsumerRuntimeEntryPort<
  TWorkspaceContext,
  TSystemContext,
  TCapabilityContext,
  TInitialContext
> {
  return createRuntimeConsumerEntryWithPersistence(dependencies, admission, trustValidation)
}

export function createRuntimeConsumerEntryWithPersistence<
  TWorkspaceContext,
  TSystemContext extends SystemContextShape,
  TCapabilityContext = unknown,
  TInitialContext extends ConsumerInitialContext = ConsumerInitialContext,
>(
  dependencies: RuntimeApplicationDependencies<TWorkspaceContext, TSystemContext, TCapabilityContext>,
  admission?: RuntimeContextAdmissionPort<TSystemContext, TCapabilityContext>,
  trustValidation?: ConsumerTrustValidationPort,
  persistence?: RuntimePersistencePort,
): ConsumerRuntimeEntryPort<TWorkspaceContext, TSystemContext, TCapabilityContext, TInitialContext> {
  if (admission === undefined) {
    throw new Error('Runtime Consumer Entry requires Admission')
  }
  const authorities = dependencies.authorities
  if (
    authorities === undefined
    || authorities === null
    || typeof authorities.consumerTrust?.validate !== 'function'
    || typeof authorities.session?.validate !== 'function'
    || typeof authorities.identity?.resolve !== 'function'
    || typeof authorities.license?.resolve !== 'function'
    || typeof authorities.capability?.resolve !== 'function'
    || typeof authorities.workspace?.resolve !== 'function'
  ) {
    throw new Error('Runtime Consumer Entry requires Authorities')
  }

  const contextCarrier = new AsyncLocalRuntimeRequestContextCarrier<
    TSystemContext,
    TCapabilityContext
  >()
  const application = createRuntimeApplication(dependencies, contextCarrier)
  const dispatcher = new RuntimeExecutionDispatcher(application, contextCarrier)
  const authorityOrchestrator = dependencies.authorityOrchestrator
    ?? new AuthorityOrchestrator(
      authorities,
      trustValidation,
      dependencies.evidence,
    )
  const entry = new ConsumerRuntimeEntryAdapter<
    TWorkspaceContext,
    TSystemContext,
    TCapabilityContext,
    TInitialContext
  >(
    application,
    admission,
    dispatcher,
    trustValidation,
    authorityOrchestrator,
  )
  if (persistence !== undefined) configureEntryPersistence(entry, persistence)
  return entry
}
