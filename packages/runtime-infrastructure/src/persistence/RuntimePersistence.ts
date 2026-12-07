export type RuntimeState =
  | 'REQUEST_RECEIVED'
  | 'UNTRUSTED_CONTEXT_RECEIVED'
  | 'AUTHORITIES_RESOLVED'
  | 'ADMISSION_VALIDATED'
  | 'EXECUTION_ALLOWED'
  | 'CORE_EXECUTION_REQUESTED'

export interface RuntimeExecutionRecord {
  readonly executionId: string
  readonly consumerReference: string
  readonly operationReference: string
  readonly state: 'REQUEST_RECEIVED'
  readonly createdAt: string
}

export interface RuntimeStateTransitionRecord {
  readonly transitionId: string
  readonly executionId: string
  readonly fromState: RuntimeState
  readonly toState: RuntimeState
  readonly transitionResult: 'accepted' | 'rejected'
  readonly createdAt: string
}

export interface RuntimeEvidenceReferenceRecord {
  readonly evidenceReferenceId: string
  readonly executionId: string
  readonly externalReference: string
  readonly providerReference: string
  readonly verificationStatus: 'unverified' | 'unavailable'
  readonly createdAt: string
}

export interface RuntimeAuditRecord {
  readonly auditId: string
  readonly executionId: string
  readonly eventType: string
  readonly createdAt: string
}

export interface RuntimeExecutionRepository {
  createExecution(record: RuntimeExecutionRecord): Promise<void>
}

export interface RuntimeStateTransitionRepository {
  recordTransition(record: RuntimeStateTransitionRecord): Promise<void>
}

export interface RuntimeEvidenceReferenceRepository {
  recordEvidenceReference(record: RuntimeEvidenceReferenceRecord): Promise<void>
}

export interface RuntimeAuditRepository {
  recordAudit(record: RuntimeAuditRecord): Promise<void>
}

export type RuntimePersistence = RuntimeExecutionRepository
  & RuntimeStateTransitionRepository
  & RuntimeEvidenceReferenceRepository
  & RuntimeAuditRepository

export type RuntimePersistenceFailure = 'invalid_record' | 'conflict' | 'unavailable' | 'invalid_configuration'

export class RuntimePersistenceError extends Error {
  constructor(
    readonly reason: RuntimePersistenceFailure,
    readonly originalError?: unknown,
  ) {
    super(`Runtime persistence failed: ${reason}`)
    this.name = 'RuntimePersistenceError'
  }
}

export async function persistBeforeOperation<T>(
  persist: () => Promise<void>,
  operation: () => Promise<T>,
): Promise<T> {
  await persist()
  return operation()
}
