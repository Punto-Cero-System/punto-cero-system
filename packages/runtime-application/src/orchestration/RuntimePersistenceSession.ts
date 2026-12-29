import { randomUUID } from 'node:crypto'
import { ConsumerTrustValidationError } from '../ports/ConsumerTrustValidationPort'
import type { RuntimePersistencePort, RuntimePersistenceState } from '../ports/RuntimePersistencePort'
import type { EvidenceResult } from '../ports/RuntimeEvidenceVerificationPort'

export class RuntimePersistenceUnavailableError extends ConsumerTrustValidationError {
  constructor(message: string, cause?: unknown) {
    super('unavailable', message)
    this.name = 'RuntimePersistenceUnavailableError'
    if (cause !== undefined) Object.defineProperty(this, 'cause', { value: cause })
  }
}

type PendingRecord =
  | { readonly kind: 'transition'; readonly record: Parameters<RuntimePersistencePort['recordTransition']>[0] }
  | { readonly kind: 'evidence'; readonly record: Parameters<RuntimePersistencePort['storeEvidenceReference']>[0] }

export class RuntimePersistenceSession {
  private readonly executionId = randomUUID()
  private readonly receivedAt = new Date().toISOString()
  private readonly pending: PendingRecord[] = []
  private phase: 'collecting' | 'writing' | 'active' | 'failed' = 'collecting'

  constructor(private readonly persistence?: RuntimePersistencePort) {}

  private async write(operation: (persistence: RuntimePersistencePort) => Promise<void>): Promise<void> {
    if (this.persistence === undefined) {
      throw new RuntimePersistenceUnavailableError('Runtime persistence is not configured')
    }
    try {
      await operation(this.persistence)
    } catch (error) {
      throw new RuntimePersistenceUnavailableError('Runtime persistence failed', error)
    }
  }

  async start(consumerReference: string, operationReference: string): Promise<void> {
    if (this.phase !== 'collecting') {
      throw new RuntimePersistenceUnavailableError('Runtime persistence session cannot be started')
    }
    this.phase = 'writing'
    try {
      await this.write((persistence) => persistence.createExecution({
        executionId: this.executionId,
        consumerReference,
        operationReference,
        state: 'REQUEST_RECEIVED',
        createdAt: this.receivedAt,
      }))
      await this.write((persistence) => persistence.appendAudit({
        auditId: randomUUID(),
        executionId: this.executionId,
        eventType: 'request_received',
        createdAt: new Date().toISOString(),
      }))
      for (const record of this.pending) await this.persist(record)
      this.pending.length = 0
      this.phase = 'active'
    } catch (error) {
      this.phase = 'failed'
      throw error
    }
  }

  private async persist(pending: PendingRecord): Promise<void> {
    if (pending.kind === 'transition') {
      await this.write((persistence) => persistence.recordTransition(pending.record))
    } else {
      await this.write((persistence) => persistence.storeEvidenceReference(pending.record))
    }
  }

  private async record(pending: PendingRecord): Promise<void> {
    if (this.phase === 'collecting') {
      this.pending.push(pending)
    } else if (this.phase === 'active') {
      try {
        await this.persist(pending)
      } catch (error) {
        this.phase = 'failed'
        throw error
      }
    } else {
      throw new RuntimePersistenceUnavailableError('Runtime persistence session is not available')
    }
  }

  async transition(fromState: RuntimePersistenceState, toState: RuntimePersistenceState): Promise<void> {
    await this.record({ kind: 'transition', record: {
      transitionId: randomUUID(),
      executionId: this.executionId,
      fromState,
      toState,
      transitionResult: 'accepted',
      createdAt: new Date().toISOString(),
    } })
  }

  async storeCoreReferences(result: import('../ports/CoreExecutionPort').ExecutionResultWire): Promise<void> {
    if (this.phase !== 'active') throw new RuntimePersistenceUnavailableError('Inactive execution')
    for (const item of result.constancias) {
      const evidence = item.evidencia
      if (!evidence || typeof evidence !== 'object' || !('identificador' in evidence)
          || typeof evidence.identificador !== 'string' || !('referencia' in evidence)
          || evidence.referencia !== result.referencia_ejecucion) {
        throw new RuntimePersistenceUnavailableError('Inconsistent Core reference')
      }
      await this.record({ kind: 'evidence', record: {
        evidenceReferenceId: randomUUID(), executionId: this.executionId,
        externalReference: evidence.identificador, providerReference: result.referencia_ejecucion,
        verificationStatus: 'unverified', createdAt: new Date().toISOString(),
      } })
    }
  }

  async storeEvidence(result: Extract<EvidenceResult, { status: 'verified' }>): Promise<void> {
    await this.record({ kind: 'evidence', record: {
      evidenceReferenceId: randomUUID(),
      executionId: this.executionId,
      externalReference: result.evidenceId,
      providerReference: result.providerId,
      verificationStatus: 'unverified',
      createdAt: new Date().toISOString(),
    } })
  }
}
