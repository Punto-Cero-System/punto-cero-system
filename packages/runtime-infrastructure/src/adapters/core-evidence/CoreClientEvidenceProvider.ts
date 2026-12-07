import type { CoreClient } from 'punto-cero-core-client'
import type { CoreEvidenceProvider, CoreEvidenceResult } from 'punto-cero-runtime-contracts'

export interface ExecutionReference {
  readonly requestId: string
  readonly executionId: string
  readonly consumerId: string
  readonly operation: string
  readonly timestamp: string
}

export interface EvidenceReference {
  readonly execution: ExecutionReference
  readonly reference: string
}

export type EvidenceReferenceResult =
  | { readonly status: 'available'; readonly evidenceReference: EvidenceReference }
  | { readonly status: 'rejected'; readonly reason: 'invalid_execution_reference' }
  | { readonly status: 'unavailable'; readonly reason: 'core_client_disconnected' | 'core_evidence_endpoint_unavailable' }

const UNAVAILABLE: CoreEvidenceResult = { status: 'unavailable', reason: 'authority-unavailable' }

function validTimestamp(value: unknown): boolean {
  if (typeof value !== 'string') return false
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-](\d{2}):(\d{2}))$/.exec(value)
  if (match === null) return false

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = Number(match[4])
  const minute = Number(match[5])
  const second = Number(match[6])
  const offsetHour = match[8] === undefined ? 0 : Number(match[8])
  const offsetMinute = match[9] === undefined ? 0 : Number(match[9])
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  return month >= 1 && month <= 12
    && day >= 1 && day <= daysInMonth[month - 1]
    && hour <= 23 && minute <= 59 && second <= 59
    && offsetHour <= 23 && offsetMinute <= 59
    && Number.isFinite(Date.parse(value))
}

function isExecutionReference(value: unknown): value is ExecutionReference {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  const keys = ['requestId', 'executionId', 'consumerId', 'operation', 'timestamp']
  return Object.keys(record).every((key) => keys.includes(key))
    && keys.every((key) => Object.prototype.hasOwnProperty.call(record, key))
    && keys.slice(0, -1).every((key) =>
      typeof record[key] === 'string' && record[key].trim().length > 0
    )
    && validTimestamp(record.timestamp)
}

export class CoreClientEvidenceProvider implements CoreEvidenceProvider {
  static readonly evidencePath = '/api/v1/evidence'
  readonly endpoint: string
  constructor(
    private readonly client: Pick<CoreClient, 'status'>,
    endpoint: string,
  ) {
    this.endpoint = endpoint
  }

  async getEvidence(request: { readonly requestId: string }): Promise<CoreEvidenceResult> {
    if (this.client.status !== 'connected') {
      return UNAVAILABLE
    }

    if (!request.requestId || typeof request.requestId !== 'string') {
      return UNAVAILABLE
    }

    // Core L1 evidence endpoint is not yet implemented.
    // When Core L1 exposes /api/v1/evidence, this provider will call it
    // using the configured endpoint and return the evidence payload.
    // Until then, fail closed.
    return UNAVAILABLE
  }

  async getEvidenceReference(execution: ExecutionReference): Promise<EvidenceReferenceResult> {
    if (!isExecutionReference(execution)) {
      return { status: 'rejected', reason: 'invalid_execution_reference' }
    }
    if (this.client.status !== 'connected') {
      return { status: 'unavailable', reason: 'core_client_disconnected' }
    }
    return { status: 'unavailable', reason: 'core_evidence_endpoint_unavailable' }
  }
}
