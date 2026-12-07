import {
  RuntimePersistenceError,
  type RuntimeAuditRecord,
  type RuntimeEvidenceReferenceRecord,
  type RuntimeExecutionRecord,
  type RuntimePersistence,
  type RuntimeState,
  type RuntimeStateTransitionRecord,
} from './RuntimePersistence'
import {
  validateAudit,
  validateEvidenceReference,
  validateExecution,
  validateTransition,
} from './validateRuntimeRecord'

interface StoredExecution extends Omit<RuntimeExecutionRecord, 'state'> {
  readonly state: RuntimeState
  readonly updatedAt: string
}

export class InMemoryRuntimePersistence implements RuntimePersistence {
  private readonly executions = new Map<string, StoredExecution>()
  private readonly transitions = new Map<string, RuntimeStateTransitionRecord>()
  private readonly evidence = new Map<string, RuntimeEvidenceReferenceRecord>()
  private readonly audit = new Map<string, RuntimeAuditRecord>()

  async createExecution(record: RuntimeExecutionRecord): Promise<void> {
    validateExecution(record)
    if (this.executions.has(record.executionId)) throw new RuntimePersistenceError('conflict')
    this.executions.set(record.executionId, { ...record, updatedAt: record.createdAt })
  }

  async recordTransition(record: RuntimeStateTransitionRecord): Promise<void> {
    validateTransition(record)
    const execution = this.executions.get(record.executionId)
    if (execution === undefined || execution.state !== record.fromState
      || Date.parse(execution.updatedAt) > Date.parse(record.createdAt)
      || this.transitions.has(record.transitionId)) {
      throw new RuntimePersistenceError('conflict')
    }
    if (record.transitionResult === 'accepted') {
      this.executions.set(record.executionId, { ...execution, state: record.toState, updatedAt: record.createdAt })
    }
    this.transitions.set(record.transitionId, { ...record })
  }

  async recordEvidenceReference(record: RuntimeEvidenceReferenceRecord): Promise<void> {
    validateEvidenceReference(record)
    if (!this.executions.has(record.executionId) || this.evidence.has(record.evidenceReferenceId)) {
      throw new RuntimePersistenceError('conflict')
    }
    this.evidence.set(record.evidenceReferenceId, { ...record })
  }

  async recordAudit(record: RuntimeAuditRecord): Promise<void> {
    validateAudit(record)
    if (!this.executions.has(record.executionId) || this.audit.has(record.auditId)) {
      throw new RuntimePersistenceError('conflict')
    }
    this.audit.set(record.auditId, { ...record })
  }

  getExecution(executionId: string): StoredExecution | undefined {
    const execution = this.executions.get(executionId)
    return execution === undefined ? undefined : { ...execution }
  }
}
