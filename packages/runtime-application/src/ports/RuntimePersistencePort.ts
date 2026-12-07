export type RuntimePersistenceState =
  | 'REQUEST_RECEIVED'
  | 'UNTRUSTED_CONTEXT_RECEIVED'
  | 'AUTHORITIES_RESOLVED'
  | 'ADMISSION_VALIDATED'
  | 'EXECUTION_ALLOWED'
  | 'CORE_EXECUTION_REQUESTED'

export interface RuntimePersistencePort {
  createExecution(record: {
    readonly executionId: string
    readonly consumerReference: string
    readonly operationReference: string
    readonly state: 'REQUEST_RECEIVED'
    readonly createdAt: string
  }): Promise<void>
  recordTransition(record: {
    readonly transitionId: string
    readonly executionId: string
    readonly fromState: RuntimePersistenceState
    readonly toState: RuntimePersistenceState
    readonly transitionResult: 'accepted' | 'rejected'
    readonly createdAt: string
  }): Promise<void>
  storeEvidenceReference(record: {
    readonly evidenceReferenceId: string
    readonly executionId: string
    readonly externalReference: string
    readonly providerReference: string
    readonly verificationStatus: 'unverified' | 'unavailable'
    readonly createdAt: string
  }): Promise<void>
  appendAudit(record: {
    readonly auditId: string
    readonly executionId: string
    readonly eventType: string
    readonly createdAt: string
  }): Promise<void>
}
