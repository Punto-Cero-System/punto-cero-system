import type {
  RuntimeResponse,
} from 'punto-cero-runtime-contracts'
import type {
  CoreExecutionPort,
  ProvisioningAuthorityAdapter,
} from 'punto-cero-runtime-infrastructure'
import { CoreExecutionInfrastructureError } from 'punto-cero-runtime-infrastructure'
import type { RuntimeBridge } from 'punto-cero-runtime-bridge'
import type { AuthorizationService } from 'punto-cero-runtime-services'
import type {
  RuntimeApplicationOperation,
  RuntimeApplicationResult,
} from '../di/RuntimeApplicationDependencies'

type SystemContextShape = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
}

export class RuntimeOrchestrator<
  TWorkspaceContext,
  TSystemContext extends SystemContextShape,
  TCapabilityContext = unknown,
> {
  constructor(
    private readonly bridge: RuntimeBridge<TWorkspaceContext, TSystemContext, TCapabilityContext>,
    private readonly provisioning: ProvisioningAuthorityAdapter,
    private readonly authorization: AuthorizationService,
    private readonly coreExecution?: CoreExecutionPort,
  ) {}

  execute(
    operation: RuntimeApplicationOperation,
  ): Promise<RuntimeApplicationResult<TWorkspaceContext, TSystemContext, TCapabilityContext>> {
    switch (operation.kind) {
      case 'consumer-context':
        return this.bridge.resolveConsumerContext(operation.request)
      case 'workspace-context':
        return this.bridge.resolveWorkspaceContext(operation.request)
      case 'capabilities':
        return this.bridge.resolveCapabilities(operation.request)
      case 'license-context':
        return this.bridge.resolveLicenseContext(operation.request)
      case 'provisioning':
        return this.invokeAuthority(
          () => this.provisioning.resolveWorkspace(operation.request.payload),
          (result) => result.resolved,
        )
      case 'authorization':
        return this.invokeAuthority(
          () => this.authorization.evaluate(operation.request.payload),
          (result) => result.decision === 'allowed',
        )
      case 'core-execution':
        return this.executeCore(operation.request.payload)
      default: {
        const exhaustive: never = operation
        return exhaustive
      }
    }
  }

  private async executeCore(
    request: Parameters<CoreExecutionPort['execute']>[0],
  ): Promise<{ kind: 'core-execution'; execution: Awaited<ReturnType<CoreExecutionPort['execute']>> }> {
    if (this.coreExecution === undefined) {
      throw new CoreExecutionInfrastructureError()
    }

    return {
      kind: 'core-execution',
      execution: await this.coreExecution.execute(request),
    }
  }

  private async invokeAuthority<TData>(
    operation: () => Promise<TData>,
    isSuccessful: (result: TData) => boolean,
  ): Promise<RuntimeResponse<TData | null>> {
    const timestamp = new Date().toISOString()

    try {
      const data = await operation()
      return { success: isSuccessful(data), data, timestamp }
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : 'Runtime authority request failed',
        timestamp,
      }
    }
  }
}
