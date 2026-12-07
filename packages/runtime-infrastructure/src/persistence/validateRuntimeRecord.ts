import {
  RuntimePersistenceError,
  type RuntimeAuditRecord,
  type RuntimeEvidenceReferenceRecord,
  type RuntimeExecutionRecord,
  type RuntimeState,
  type RuntimeStateTransitionRecord,
} from './RuntimePersistence'

const nextStates: Partial<Record<RuntimeState, RuntimeState>> = {
  REQUEST_RECEIVED: 'UNTRUSTED_CONTEXT_RECEIVED',
  UNTRUSTED_CONTEXT_RECEIVED: 'AUTHORITIES_RESOLVED',
  AUTHORITIES_RESOLVED: 'ADMISSION_VALIDATED',
  ADMISSION_VALIDATED: 'EXECUTION_ALLOWED',
  EXECUTION_ALLOWED: 'CORE_EXECUTION_REQUESTED',
}
const states: readonly RuntimeState[] = [
  'REQUEST_RECEIVED',
  'UNTRUSTED_CONTEXT_RECEIVED',
  'AUTHORITIES_RESOLVED',
  'ADMISSION_VALIDATED',
  'EXECUTION_ALLOWED',
  'CORE_EXECUTION_REQUESTED',
]

function validateFields(value: object, fields: readonly string[]): void {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new RuntimePersistenceError('invalid_record')
  }
  const prototype = Object.getPrototypeOf(value)
  const keys = Reflect.ownKeys(value)
  if ((prototype !== Object.prototype && prototype !== null)
    || keys.length !== fields.length
    || !fields.every((field) => Object.prototype.hasOwnProperty.call(value, field))) {
    throw new RuntimePersistenceError('invalid_record')
  }
  for (const field of fields) {
    const descriptor = Object.getOwnPropertyDescriptor(value, field)
    if (descriptor === undefined || !('value' in descriptor)
      || typeof descriptor.value !== 'string'
      || descriptor.value.trim().length === 0
      || descriptor.value.length > 1024) {
      throw new RuntimePersistenceError('invalid_record')
    }
  }
}

function validateTimestamp(value: string): void {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)) {
    throw new RuntimePersistenceError('invalid_record')
  }
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())
    || date.toISOString() !== value.replace(/(?:\.(\d{1,3}))?Z$/, (_match, fraction: string | undefined) =>
      `.${(fraction ?? '').padEnd(3, '0')}Z`)) {
    throw new RuntimePersistenceError('invalid_record')
  }
}

export function validateExecution(record: RuntimeExecutionRecord): void {
  validateFields(record, ['executionId', 'consumerReference', 'operationReference', 'state', 'createdAt'])
  if (record.state !== 'REQUEST_RECEIVED') throw new RuntimePersistenceError('invalid_record')
  validateTimestamp(record.createdAt)
}

export function validateTransition(record: RuntimeStateTransitionRecord): void {
  validateFields(record, ['transitionId', 'executionId', 'fromState', 'toState', 'transitionResult', 'createdAt'])
  if (!states.includes(record.fromState) || !states.includes(record.toState)
    || (record.transitionResult !== 'accepted' && record.transitionResult !== 'rejected')
    || (record.transitionResult === 'accepted' && nextStates[record.fromState] !== record.toState)) {
    throw new RuntimePersistenceError('invalid_record')
  }
  validateTimestamp(record.createdAt)
}

export function validateEvidenceReference(record: RuntimeEvidenceReferenceRecord): void {
  validateFields(record, [
    'evidenceReferenceId', 'executionId', 'externalReference', 'providerReference',
    'verificationStatus', 'createdAt',
  ])
  if (record.verificationStatus !== 'unverified' && record.verificationStatus !== 'unavailable') {
    throw new RuntimePersistenceError('invalid_record')
  }
  validateTimestamp(record.createdAt)
}

export function validateAudit(record: RuntimeAuditRecord): void {
  validateFields(record, ['auditId', 'executionId', 'eventType', 'createdAt'])
  validateTimestamp(record.createdAt)
}
