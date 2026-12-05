import { ConsumerRuntimeEntryAdapter } from '../application/ConsumerRuntimeEntryAdapter'
import type { ConsumerInitialContext, ConsumerRuntimeEntryPort } from '../ports/ConsumerRuntimeEntryPort'
import type { RuntimeContextAdmissionPort } from '../ports/RuntimeContextAdmissionPort'
import type { RuntimeApplicationDependencies } from '../di/RuntimeApplicationDependencies'
import { AsyncLocalRuntimeRequestContextCarrier } from '../context/AsyncLocalRuntimeRequestContextCarrier'
import { RuntimeExecutionDispatcher } from '../orchestration/RuntimeExecutionDispatcher'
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
): ConsumerRuntimeEntryPort<
  TWorkspaceContext,
  TSystemContext,
  TCapabilityContext,
  TInitialContext
> {
  if (admission === undefined) {
    throw new Error('Runtime Consumer Entry requires Admission')
  }

  const contextCarrier = new AsyncLocalRuntimeRequestContextCarrier<
    TSystemContext,
    TCapabilityContext
  >()
  const application = createRuntimeApplication(dependencies, contextCarrier)
  const dispatcher = new RuntimeExecutionDispatcher(application, contextCarrier)
  return new ConsumerRuntimeEntryAdapter<
    TWorkspaceContext,
    TSystemContext,
    TCapabilityContext,
    TInitialContext
  >(application, admission, dispatcher)
}
