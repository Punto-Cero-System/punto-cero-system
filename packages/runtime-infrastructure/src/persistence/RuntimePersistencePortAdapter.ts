import type {
  RuntimeAuditRecord,
  RuntimeEvidenceReferenceRecord,
  RuntimeExecutionRecord,
  RuntimePersistence,
  RuntimeStateTransitionRecord,
} from './RuntimePersistence'

export class RuntimePersistencePortAdapter {
  constructor(private readonly repository: RuntimePersistence) {}

  createExecution(record: RuntimeExecutionRecord): Promise<void> {
    return this.repository.createExecution(record)
  }

  recordTransition(record: RuntimeStateTransitionRecord): Promise<void> {
    return this.repository.recordTransition(record)
  }

  storeEvidenceReference(record: RuntimeEvidenceReferenceRecord): Promise<void> {
    return this.repository.recordEvidenceReference(record)
  }

  appendAudit(record: RuntimeAuditRecord): Promise<void> {
    return this.repository.recordAudit(record)
  }
}
