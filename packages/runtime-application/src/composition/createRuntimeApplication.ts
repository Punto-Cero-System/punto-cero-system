import { RuntimeBridge, RuntimeServiceAdapter } from 'punto-cero-runtime-bridge'
import type { RuntimeServiceBindings } from 'punto-cero-runtime-bridge'
import { RuntimeApplication } from '../application/RuntimeApplication'
import type { RuntimeApplicationDependencies } from '../di/RuntimeApplicationDependencies'
import { RuntimeOrchestrator } from '../orchestration/RuntimeOrchestrator'
import type { RuntimeRequestContextCarrier } from 'punto-cero-runtime-services'

type SystemContextShape = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
}

export function createRuntimeApplication<
  TWorkspaceContext,
  TSystemContext extends SystemContextShape,
  TCapabilityContext = unknown,
>(
  dependencies: RuntimeApplicationDependencies<
    TWorkspaceContext,
    TSystemContext,
    TCapabilityContext
  >,
  contextCarrier?: RuntimeRequestContextCarrier<TSystemContext, TCapabilityContext>,
): RuntimeApplication<TWorkspaceContext, TSystemContext, TCapabilityContext> {
  const serviceBindings: RuntimeServiceBindings<
    TWorkspaceContext,
    TSystemContext,
    TCapabilityContext
  > = {
    consumerRegistry: dependencies.adapters.consumerRegistry,
    workspace: dependencies.adapters.workspace,
    capability: dependencies.adapters.capability,
    context: dependencies.adapters.context,
    license: dependencies.adapters.license,
  }

  const serviceAdapter = new RuntimeServiceAdapter(
    serviceBindings,
    undefined,
    contextCarrier,
  )
  const bridge = new RuntimeBridge(serviceAdapter)
  const orchestrator = new RuntimeOrchestrator(
    bridge,
    dependencies.adapters.provisioning,
    dependencies.adapters.authorization,
    dependencies.adapters.coreExecution,
  )

  return new RuntimeApplication(orchestrator)
}
