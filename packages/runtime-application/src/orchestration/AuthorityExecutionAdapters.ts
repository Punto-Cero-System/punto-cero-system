import type {
  CapabilityResolution,
  VerifiedConsumerPrincipal,
  WorkspaceLaunchResolution,
} from 'punto-cero-runtime-contracts'
import type { RuntimeApplicationAuthorities } from '../di/RuntimeApplicationDependencies'
import {
  ConsumerTrustValidationError,
  type ConsumerTrustValidationPort,
} from '../ports/ConsumerTrustValidationPort'
import type { RuntimeAuthorityResult } from '../ports/RuntimeAuthorityResult'
import type { RuntimeEvidenceInputs } from '../ports/RuntimeEvidenceAdapterPort'
import type {
  AuthorityExecutionContext,
  AuthorityExecutionStepPort,
  AuthorityExecutionStepResult,
} from './AuthorityExecutionContext'

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasOnlyKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).every((key) => keys.includes(key))
}

function isVerifiedConsumerPrincipal(
  value: unknown,
): value is VerifiedConsumerPrincipal {
  return isRecord(value)
    && hasOnlyKeys(value, [
      'consumerId',
      'trustStatus',
      'scopes',
      'capabilities',
      'externalReference',
    ])
    && isNonEmptyString(value.consumerId)
    && value.trustStatus === 'trusted'
    && Array.isArray(value.scopes)
    && value.scopes.every(isNonEmptyString)
    && Array.isArray(value.capabilities)
    && value.capabilities.every(isNonEmptyString)
    && (
      value.externalReference === undefined
      || isNonEmptyString(value.externalReference)
    )
}

function unavailable(
  authority: AuthorityExecutionStepPort['authority'],
  reason: string,
  context: AuthorityExecutionContext,
): AuthorityExecutionStepResult {
  return { status: 'unavailable', authority, reason, context }
}

function rejected(
  authority: AuthorityExecutionStepPort['authority'],
  reason: string,
  context: AuthorityExecutionContext,
): AuthorityExecutionStepResult {
  return { status: 'rejected', authority, reason, context }
}

function isUnavailable<TResolution>(
  result: RuntimeAuthorityResult<TResolution>,
): result is { status: 'unavailable'; reason: 'authority-unavailable' } {
  return result.status === 'unavailable'
}

class ConsumerTrustExecutionAdapter implements AuthorityExecutionStepPort {
  readonly authority = 'consumerTrust' as const

  constructor(
    private readonly authorityPort: RuntimeApplicationAuthorities['consumerTrust'],
    private readonly legacyTrustValidation?: ConsumerTrustValidationPort,
  ) {}

  async execute(
    context: AuthorityExecutionContext,
  ): Promise<AuthorityExecutionStepResult> {
    const result = await this.authorityPort.validate({
      requestId: context.requestId,
      credentialReference: context.credentialReference,
    })
    if (isUnavailable(result)) {
      return unavailable(this.authority, result.reason, context)
    }

    const principal = result.resolution
    if (
      !isVerifiedConsumerPrincipal(principal)
      || !principal.scopes.includes('runtime.execute')
    ) {
      return rejected(this.authority, 'Consumer Trust Authority rejected the caller', context)
    }

    if (this.legacyTrustValidation === undefined) {
      return unavailable(
        this.authority,
        'Consumer trust validation is not configured',
        context,
      )
    }

    let legacyPrincipal: VerifiedConsumerPrincipal
    try {
      legacyPrincipal = await this.legacyTrustValidation.validate({
        requestId: context.requestId,
        credentialReference: context.credentialReference,
      })
    } catch (error) {
      if (error instanceof ConsumerTrustValidationError) {
        return error.code === 'unavailable'
          ? unavailable(this.authority, error.message, context)
          : rejected(this.authority, error.message, context)
      }
      throw error
    }
    if (
      !isVerifiedConsumerPrincipal(legacyPrincipal)
      || !legacyPrincipal.scopes.includes('runtime.execute')
      || legacyPrincipal.consumerId !== principal.consumerId
    ) {
      return rejected(
        this.authority,
        'Consumer trust validation did not confirm the Authority principal',
        context,
      )
    }

    return {
      status: 'resolved',
      context: { ...context, consumerPrincipal: principal },
    }
  }
}

class SessionExecutionAdapter implements AuthorityExecutionStepPort {
  readonly authority = 'session' as const

  constructor(
    private readonly authorityPort: RuntimeApplicationAuthorities['session'],
  ) {}

  async execute(
    context: AuthorityExecutionContext,
    evidence: RuntimeEvidenceInputs,
  ): Promise<AuthorityExecutionStepResult> {
    if (evidence.session?.evidence === undefined || evidence.session.evidence === null) {
      return unavailable(this.authority, 'Session evidence is unavailable', context)
    }
    const result = await this.authorityPort.validate({
      requestId: context.requestId,
      sessionReference: context.sessionReference,
      evidence: evidence.session.evidence,
    })
    if (isUnavailable(result)) {
      return unavailable(this.authority, result.reason, context)
    }

    const session = result.resolution
    if (!session.valid) {
      return rejected(this.authority, 'Session Authority rejected the session', context)
    }

    return {
      status: 'resolved',
      context: { ...context, sessionValidation: session },
    }
  }
}

class IdentityExecutionAdapter implements AuthorityExecutionStepPort {
  readonly authority = 'identity' as const

  constructor(
    private readonly authorityPort: RuntimeApplicationAuthorities['identity'],
  ) {}

  async execute(
    context: AuthorityExecutionContext,
    evidence: RuntimeEvidenceInputs,
  ): Promise<AuthorityExecutionStepResult> {
    if (evidence.identity?.evidence === undefined || evidence.identity.evidence === null) {
      return unavailable(this.authority, 'Identity evidence is unavailable', context)
    }
    const consumerPrincipal = context.consumerPrincipal
    const session = context.sessionValidation
    if (consumerPrincipal === undefined || session?.valid !== true) {
      return rejected(this.authority, 'Identity prerequisites are unavailable', context)
    }

    const result = await this.authorityPort.resolve({
      requestId: context.requestId,
      consumerId: consumerPrincipal.consumerId,
      consumerIdentityReference: context.identityReference
        ?? session.principalReference,
      evidence: evidence.identity.evidence,
    })
    if (isUnavailable(result)) {
      return unavailable(this.authority, result.reason, context)
    }

    const identity = result.resolution
    if (
      !identity.resolved
      || identity.consumerId !== consumerPrincipal.consumerId
      || !isNonEmptyString(identity.globalIdentityReference)
    ) {
      return rejected(
        this.authority,
        'Identity Authority could not resolve the principal',
        context,
      )
    }

    return {
      status: 'resolved',
      context: { ...context, globalIdentityResolution: identity },
    }
  }
}

class LicenseExecutionAdapter implements AuthorityExecutionStepPort {
  readonly authority = 'license' as const

  constructor(
    private readonly authorityPort: RuntimeApplicationAuthorities['license'],
  ) {}

  async execute(
    context: AuthorityExecutionContext,
    evidence: RuntimeEvidenceInputs,
  ): Promise<AuthorityExecutionStepResult> {
    if (evidence.license?.evidence === undefined || evidence.license.evidence === null) {
      return unavailable(this.authority, 'License evidence is unavailable', context)
    }
    if (!isNonEmptyString(context.licenseReference)) {
      return unavailable(
        this.authority,
        'License authority reference is unavailable',
        context,
      )
    }

    const result = await this.authorityPort.resolve({
      requestId: context.requestId,
      licenseId: context.licenseReference,
      evidence: evidence.license.evidence,
    })
    if (isUnavailable(result)) {
      return unavailable(this.authority, result.reason, context)
    }

    const license = result.resolution
    if (!license.active) {
      return rejected(
        this.authority,
        'License Authority did not resolve an active license',
        context,
      )
    }

    return {
      status: 'resolved',
      context: { ...context, licenseResolution: license },
    }
  }
}

class CapabilityExecutionAdapter implements AuthorityExecutionStepPort {
  readonly authority = 'capability' as const

  constructor(
    private readonly authorityPort: RuntimeApplicationAuthorities['capability'],
  ) {}

  async execute(
    context: AuthorityExecutionContext,
    evidence: RuntimeEvidenceInputs,
  ): Promise<AuthorityExecutionStepResult> {
    if (evidence.capability?.evidence === undefined || evidence.capability.evidence === null) {
      return unavailable(this.authority, 'Capability evidence is unavailable', context)
    }
    if (context.capabilityReferences.length === 0) {
      return unavailable(
        this.authority,
        'Capability authority reference is unavailable',
        context,
      )
    }

    const capabilities: CapabilityResolution[] = []
    for (const capabilityId of context.capabilityReferences) {
      const result = await this.authorityPort.resolve({
        requestId: context.requestId,
        capabilityId,
        evidence: evidence.capability.evidence,
      })
      if (isUnavailable(result)) {
        return unavailable(this.authority, result.reason, context)
      }

      const capability = result.resolution
      if (
        !isRecord(capability)
        || !isNonEmptyString(capability.capabilityId)
        || typeof capability.enabled !== 'boolean'
      ) {
        return unavailable(
          this.authority,
          'Capability Authority returned an incomplete resolution',
          context,
        )
      }
      if (!capability.enabled) {
        return rejected(
          this.authority,
          'Capability Authority did not enable the requested capability',
          context,
        )
      }
      capabilities.push(capability)
    }

    return {
      status: 'resolved',
      context: { ...context, capabilityResolutions: capabilities },
    }
  }
}

class WorkspaceExecutionAdapter implements AuthorityExecutionStepPort {
  readonly authority = 'workspace' as const

  constructor(
    private readonly authorityPort: RuntimeApplicationAuthorities['workspace'],
  ) {}

  async execute(
    context: AuthorityExecutionContext,
    evidence: RuntimeEvidenceInputs,
  ): Promise<AuthorityExecutionStepResult> {
    if (evidence.workspace?.evidence === undefined || evidence.workspace.evidence === null) {
      return unavailable(this.authority, 'Workspace evidence is unavailable', context)
    }
    const session = context.sessionValidation
    const identity = context.globalIdentityResolution
    if (
      session?.valid !== true
      || identity?.resolved !== true
      || !isNonEmptyString(context.workspaceReference)
    ) {
      return unavailable(
        this.authority,
        'Workspace launch references are unavailable',
        context,
      )
    }

    const result = await this.authorityPort.resolve({
      requestId: context.requestId,
      sessionReference: session.sessionReference,
      globalIdentityReference: identity.globalIdentityReference,
      workspaceId: context.workspaceReference,
      evidence: evidence.workspace.evidence,
    })
    if (isUnavailable(result)) {
      return unavailable(this.authority, result.reason, context)
    }

    const workspaceLaunch: WorkspaceLaunchResolution = result.resolution
    if (!workspaceLaunch.resolved) {
      return rejected(
        this.authority,
        'Workspace Authority could not resolve a launch',
        context,
      )
    }

    return {
      status: 'resolved',
      context: {
        ...context,
        workspaceResolution: workspaceLaunch.workspace,
        workspaceLaunchResolution: workspaceLaunch,
      },
    }
  }
}

export function createAuthorityExecutionAdapters(
  authorities: RuntimeApplicationAuthorities,
  legacyTrustValidation?: ConsumerTrustValidationPort,
): readonly AuthorityExecutionStepPort[] {
  return [
    new ConsumerTrustExecutionAdapter(authorities.consumerTrust, legacyTrustValidation),
    new SessionExecutionAdapter(authorities.session),
    new IdentityExecutionAdapter(authorities.identity),
    new LicenseExecutionAdapter(authorities.license),
    new CapabilityExecutionAdapter(authorities.capability),
    new WorkspaceExecutionAdapter(authorities.workspace),
  ]
}
