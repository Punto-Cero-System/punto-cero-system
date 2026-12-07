import type {
  CapabilityResolution,
  GlobalIdentityResolution,
  LicenseResolution,
  SessionValidationResult,
  VerifiedConsumerPrincipal,
  WorkspaceLaunchResolution,
} from 'punto-cero-runtime-contracts'
import type {
  AuthorityExecutionContext,
  AuthorityName,
} from '../orchestration/AuthorityExecutionContext'
import type { RuntimeApplicationOperation } from '../di/RuntimeApplicationDependencies'
import type {
  ConsumerInitialContext,
  ConsumerIntegrationRequest,
} from './ConsumerRuntimeEntryPort'

export type { AuthorityName } from '../orchestration/AuthorityExecutionContext'

export type AuthorityOrchestrationRequest = Pick<
  ConsumerIntegrationRequest<RuntimeApplicationOperation, ConsumerInitialContext>,
  | 'requestId'
  | 'credentialReference'
  | 'principalReference'
  | 'identityReference'
  | 'initialContext'
  | 'operation'
>

export interface AuthorityPipelineResolution {
  consumerPrincipal: VerifiedConsumerPrincipal
  session: SessionValidationResult
  identity: GlobalIdentityResolution
  license: LicenseResolution
  capabilities: CapabilityResolution[]
  workspaceLaunch: WorkspaceLaunchResolution
}

export type AuthorityOrchestrationResult =
  | {
      status: 'resolved'
      resolution: AuthorityPipelineResolution
      context: AuthorityExecutionContext
    }
  | {
      status: 'unavailable'
      authority: AuthorityName
      reason: string
      context: AuthorityExecutionContext
    }
  | {
      status: 'rejected'
      authority: AuthorityName
      reason: string
      context: AuthorityExecutionContext
    }

export interface AuthorityOrchestratorPort {
  execute(
    request: AuthorityOrchestrationRequest | AuthorityExecutionContext,
  ): Promise<AuthorityOrchestrationResult>
}
