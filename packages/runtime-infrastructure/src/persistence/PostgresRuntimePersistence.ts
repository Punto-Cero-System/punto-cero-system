import {
  RuntimePersistenceError,
  type RuntimeAuditRecord,
  type RuntimeEvidenceReferenceRecord,
  type RuntimeExecutionRecord,
  type RuntimePersistence,
  type RuntimeStateTransitionRecord,
} from './RuntimePersistence'
import {
  validateAudit,
  validateEvidenceReference,
  validateExecution,
  validateTransition,
} from './validateRuntimeRecord'

export interface RuntimePostgresClient {
  query(text: string, values: string[]): Promise<{ rowCount: number | null }>
}

export class PostgresRuntimePersistence implements RuntimePersistence {
  constructor(private readonly client: RuntimePostgresClient) {}

  private async write(sql: string, values: string[]): Promise<void> {
    let result: { rowCount: number | null }
    try {
      result = await this.client.query(sql, values)
    } catch (error) {
      throw new RuntimePersistenceError('unavailable', error)
    }
    if (result.rowCount !== 1) throw new RuntimePersistenceError('conflict')
  }

  async createExecution(record: RuntimeExecutionRecord): Promise<void> {
    validateExecution(record)
    await this.write(
      `INSERT INTO runtime.runtime_executions
       (execution_id, consumer_reference, operation_reference, state, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $5)`,
      [record.executionId, record.consumerReference, record.operationReference, record.state, record.createdAt],
    )
  }

  async recordTransition(record: RuntimeStateTransitionRecord): Promise<void> {
    validateTransition(record)
    if (record.transitionResult === 'rejected') {
      await this.write(
        `WITH current_execution AS (
           SELECT execution_id FROM runtime.runtime_executions
           WHERE execution_id = $2 AND state = $3 AND updated_at <= $5 FOR UPDATE
         )
         INSERT INTO runtime.runtime_state_transitions
         (transition_id, execution_id, from_state, to_state, transition_result, created_at)
         SELECT $1, execution_id, $3, $4, 'rejected', $5 FROM current_execution`,
        [record.transitionId, record.executionId, record.fromState, record.toState, record.createdAt],
      )
      return
    }
    await this.write(
      `WITH updated AS (
         UPDATE runtime.runtime_executions SET state = $4, updated_at = $5
         WHERE execution_id = $2 AND state = $3 AND updated_at <= $5
         RETURNING execution_id
       )
       INSERT INTO runtime.runtime_state_transitions
       (transition_id, execution_id, from_state, to_state, transition_result, created_at)
       SELECT $1, execution_id, $3, $4, 'accepted', $5 FROM updated`,
      [record.transitionId, record.executionId, record.fromState, record.toState, record.createdAt],
    )
  }

  async recordEvidenceReference(record: RuntimeEvidenceReferenceRecord): Promise<void> {
    validateEvidenceReference(record)
    await this.write(
      `INSERT INTO runtime.runtime_evidence_references
       (evidence_reference_id, execution_id, external_reference, provider_reference, verification_status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [record.evidenceReferenceId, record.executionId, record.externalReference,
        record.providerReference, record.verificationStatus, record.createdAt],
    )
  }

  async recordAudit(record: RuntimeAuditRecord): Promise<void> {
    validateAudit(record)
    await this.write(
      `INSERT INTO runtime.runtime_audit_records
       (audit_id, execution_id, event_type, event_metadata, created_at)
       VALUES ($1, $2, $3, '{}'::jsonb, $4)`,
      [record.auditId, record.executionId, record.eventType, record.createdAt],
    )
  }
}
