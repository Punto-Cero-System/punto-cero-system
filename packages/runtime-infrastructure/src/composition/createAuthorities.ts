import { ConsumerTrustAuthority } from '../adapters/consumer-trust/ConsumerTrustAuthority'
import { ConsumerTrustService } from '../adapters/consumer-trust/ConsumerTrustService'
import { SessionAuthority } from '../adapters/session/SessionAuthority'
import { SessionService } from '../adapters/session/SessionService'
import { MemorySessionRepository } from '../adapters/session/MemorySessionRepository'
import type { SessionRepository } from '../adapters/session/SessionRepository'
import type { SessionVerifier, SessionEvidenceProvider } from '../adapters/session/SessionValidation'
import type { IdentityAuthority } from '../adapters/identity/IdentityAuthority'
import { LicenseAuthority } from '../adapters/license/LicenseAuthority'
import { LicenseService } from '../adapters/license/LicenseService'
import { MemoryLicenseRepository } from '../adapters/license/MemoryLicenseRepository'
import type { WorkspaceAuthority } from '../adapters/workspace/WorkspaceAuthority'
import { UnavailableIdentityAuthority } from '../adapters/authorities/UnavailableIdentityAuthority'
import { UnavailableCapabilityAuthority } from '../adapters/authorities/UnavailableCapabilityAuthority'
import { UnavailableWorkspaceAuthority } from '../adapters/authorities/UnavailableWorkspaceAuthority'
import { createConsumerTrustRepository } from './createConsumerTrustRepository'
import {
  InfrastructureCapabilityAuthority,
  InfrastructureConsumerTrustAuthority,
  type InfrastructureCapabilityResolverBinding,
  type InfrastructureConsumerRegistryBinding,
} from '../adapters/authorities/InfrastructureAuthorityBindings'

export interface InfrastructureAuthorityBindings {
  consumerRegistry: InfrastructureConsumerRegistryBinding
  capabilityResolver: InfrastructureCapabilityResolverBinding
}

export interface SessionAuthorityBindings {
  repository: SessionRepository
  verifier: SessionVerifier
  evidenceProvider: SessionEvidenceProvider
}

export function createAuthorities(
  infrastructure?: InfrastructureAuthorityBindings,
  session?: SessionAuthorityBindings,
) {
  const identity: Pick<IdentityAuthority, 'resolve'> = new UnavailableIdentityAuthority()
  const capability =
    infrastructure
      ? new InfrastructureCapabilityAuthority(infrastructure.capabilityResolver)
      : new UnavailableCapabilityAuthority()
  const workspace: Pick<WorkspaceAuthority, 'resolve'> = new UnavailableWorkspaceAuthority()

  return {
    consumerTrust: infrastructure
      ? new InfrastructureConsumerTrustAuthority(infrastructure.consumerRegistry)
      : new ConsumerTrustAuthority(
          new ConsumerTrustService(createConsumerTrustRepository()),
        ),
    session: new SessionAuthority(session
      ? new SessionService(session.repository, session.verifier, session.evidenceProvider)
      : new SessionService(new MemorySessionRepository())),
    identity,
    license: new LicenseAuthority(new LicenseService(new MemoryLicenseRepository())),
    capability,
    workspace,
  }
}
