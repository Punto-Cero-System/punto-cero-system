import type { ContextEnvelope } from 'punto-cero-runtime-contracts'
import { AdmissionPolicy } from './AdmissionPolicy'
import { RuntimeContextAssemblyService } from './RuntimeContextAssemblyService'
import type { AdmissionPort, AdmissionRequest } from './AdmissionPort'

type RuntimeSystemContext = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
}

export class AdmissionService<
  TSystemContext extends RuntimeSystemContext,
  TCapabilityContext = unknown,
> {
  private readonly contextAssembly = new RuntimeContextAssemblyService()

  constructor(
    private readonly createContextEnvelope: () => ContextEnvelope<TSystemContext, TCapabilityContext>,
    private readonly policy: AdmissionPort = new AdmissionPolicy(),
  ) {}

  async admitContext(request: AdmissionRequest) {
    const result = this.policy.evaluate({
      consumerId: request.consumerId,
      verifiedPrincipal: request.verifiedPrincipal,
      authorityExecutionContext: this.contextAssembly.assemble(request.authorityExecutionContext),
    })
    if (result.status !== 'admitted') {
      return { ...result, resolutions: [] }
    }
    return { status: 'admitted' as const, contextEnvelope: this.createContextEnvelope(), resolutions: [] }
  }
}
