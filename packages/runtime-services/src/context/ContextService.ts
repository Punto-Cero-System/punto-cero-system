import type { ContextEnvelope } from 'punto-cero-runtime-contracts'

type SystemContextShape = {
  identity: unknown
  organization: unknown
  workspace: unknown
  license: unknown
}

export class ContextService<TSystemContext extends SystemContextShape, TCapabilityContext = unknown> {
  constructor(
    private readonly systemContext: TSystemContext,
    private readonly capabilityContext?: TCapabilityContext,
  ) {}

  getIdentityContext(): TSystemContext['identity'] {
    return this.systemContext.identity
  }

  getOrganizationContext(): TSystemContext['organization'] {
    return this.systemContext.organization
  }

  getWorkspaceContext(): TSystemContext['workspace'] {
    return this.systemContext.workspace
  }

  getLicenseContext(): TSystemContext['license'] {
    return this.systemContext.license
  }

  getCapabilityContext(): TCapabilityContext | undefined {
    return this.capabilityContext
  }

  getContextEnvelope(
    requestContext?: Readonly<ContextEnvelope<TSystemContext, TCapabilityContext>>,
  ): ContextEnvelope<TSystemContext, TCapabilityContext> {
    if (requestContext !== undefined) {
      return requestContext
    }

    return {
      systemContext: this.systemContext,
      capabilityContext: this.capabilityContext,
    }
  }
}
