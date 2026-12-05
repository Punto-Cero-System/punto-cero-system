import type { RuntimeApplication } from '../application/RuntimeApplication'
import type {
  RuntimeApplicationResult,
} from '../di/RuntimeApplicationDependencies'
import type { RuntimeExecutionRequest } from './RuntimeExecutionRequest'
import type { RuntimeRequestContextCarrier } from 'punto-cero-runtime-services'

type SystemContextShape = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
}

export class RuntimeExecutionDispatcher<
  TWorkspaceContext,
  TSystemContext extends SystemContextShape,
  TCapabilityContext = unknown,
> {
  constructor(
    private readonly application: RuntimeApplication<
      TWorkspaceContext,
      TSystemContext,
      TCapabilityContext
    >,
    private readonly contextCarrier: RuntimeRequestContextCarrier<
      TSystemContext,
      TCapabilityContext
    >,
  ) {}

  dispatch(
    request: RuntimeExecutionRequest<TSystemContext, TCapabilityContext>,
  ): Promise<RuntimeApplicationResult<TWorkspaceContext, TSystemContext, TCapabilityContext>> {
    return this.contextCarrier.run(
      {
        requestId: request.requestId,
        contextEnvelope: request.contextEnvelope,
      },
      () => this.application.execute(request.operation),
    )
  }
}
