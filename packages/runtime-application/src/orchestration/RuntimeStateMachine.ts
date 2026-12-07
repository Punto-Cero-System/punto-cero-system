import type { RuntimeApplicationOperation } from '../di/RuntimeApplicationDependencies'
import type { RuntimeContextInput } from '../ports/RuntimeContextAdmissionPort'
import type { AuthorityOrchestrationResult } from '../ports/AuthorityOrchestratorPort'
import type { ContextEnvelopeValidationResult } from '../validation/ContextEnvelopeValidator'
import type { AuthorityExecutionContext } from './AuthorityExecutionContext'
import { consumeVerifiedAuthorityResult } from './AuthorityOrchestrator'
import { ConsumerTrustValidationError } from '../ports/ConsumerTrustValidationPort'
import type { RuntimePersistenceState } from '../ports/RuntimePersistencePort'

export class RuntimeStateMachine {
  private state: RuntimePersistenceState = 'REQUEST_RECEIVED'

  constructor(
    private readonly persistTransition?: (from: RuntimePersistenceState, to: RuntimePersistenceState) => Promise<void>,
  ) {}

  private async advance(from: RuntimePersistenceState, to: RuntimePersistenceState): Promise<void> {
    if (this.state !== from) {
      throw new Error(`Invalid Runtime state transition: ${this.state} -> ${to}`)
    }
    if (this.persistTransition !== undefined) await this.persistTransition(from, to)
    this.state = to
  }

  async receiveContext(context: RuntimeContextInput): Promise<void> {
    if (context === null || typeof context !== 'object' || Array.isArray(context)) {
      throw new Error('Untrusted Runtime context is missing')
    }
    await this.advance('REQUEST_RECEIVED', 'UNTRUSTED_CONTEXT_RECEIVED')
  }

  resolveAuthorities(
    result: AuthorityOrchestrationResult,
    request: AuthorityExecutionContext,
  ): Promise<void> {
    if (
      result.status !== 'resolved'
      || !consumeVerifiedAuthorityResult(result, request)
    ) {
      throw new ConsumerTrustValidationError('unavailable', 'Verified Authority evidence is unavailable')
    }
    return this.advance('UNTRUSTED_CONTEXT_RECEIVED', 'AUTHORITIES_RESOLVED')
  }

  async validateAdmission(admission: { readonly status: 'admitted' | 'rejected' | 'unavailable' }): Promise<void> {
    if (admission.status !== 'admitted') {
      throw new Error('Runtime Admission was not approved')
    }
    await this.advance('AUTHORITIES_RESOLVED', 'ADMISSION_VALIDATED')
  }

  async allowExecution(validation: ContextEnvelopeValidationResult): Promise<void> {
    if (!validation.valid) {
      throw new Error(validation.reason)
    }
    await this.advance('ADMISSION_VALIDATED', 'EXECUTION_ALLOWED')
  }

  async requestCoreExecution(operation: RuntimeApplicationOperation): Promise<void> {
    if (operation.kind !== 'core-execution') {
      throw new Error('Runtime operation is not a Core execution')
    }
    await this.advance('EXECUTION_ALLOWED', 'CORE_EXECUTION_REQUESTED')
  }
}
