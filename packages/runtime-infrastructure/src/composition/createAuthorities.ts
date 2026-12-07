import { ConsumerTrustAuthority } from '../adapters/consumer-trust/ConsumerTrustAuthority'
import { ConsumerTrustService } from '../adapters/consumer-trust/ConsumerTrustService'
import { SessionAuthority } from '../adapters/session/SessionAuthority'
import { SessionService } from '../adapters/session/SessionService'
import { MemorySessionRepository } from '../adapters/session/MemorySessionRepository'
import type { IdentityAuthority } from '../adapters/identity/IdentityAuthority'
import { LicenseAuthority } from '../adapters/license/LicenseAuthority'
import { LicenseService } from '../adapters/license/LicenseService'
import { MemoryLicenseRepository } from '../adapters/license/MemoryLicenseRepository'
import type { CapabilityAuthority } from '../adapters/capability/CapabilityAuthority'
import type { WorkspaceAuthority } from '../adapters/workspace/WorkspaceAuthority'
import { UnavailableIdentityAuthority } from '../adapters/authorities/UnavailableIdentityAuthority'
import { UnavailableCapabilityAuthority } from '../adapters/authorities/UnavailableCapabilityAuthority'
import { UnavailableWorkspaceAuthority } from '../adapters/authorities/UnavailableWorkspaceAuthority'
import { createConsumerTrustRepository } from './createConsumerTrustRepository'

export function createAuthorities() {
  const identity: Pick<IdentityAuthority, 'resolve'> = new UnavailableIdentityAuthority()
  const capability: Pick<CapabilityAuthority, 'resolve'> = new UnavailableCapabilityAuthority()
  const workspace: Pick<WorkspaceAuthority, 'resolve'> = new UnavailableWorkspaceAuthority()

  return {
    consumerTrust: new ConsumerTrustAuthority(
      new ConsumerTrustService(createConsumerTrustRepository()),
    ),
    session: new SessionAuthority(new SessionService(new MemorySessionRepository())),
    identity,
    license: new LicenseAuthority(new LicenseService(new MemoryLicenseRepository())),
    capability,
    workspace,
  }
}
