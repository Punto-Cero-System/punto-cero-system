const assert = require('node:assert/strict')
const { test } = require('node:test')

const {
  RuntimePersistenceError,
  persistBeforeOperation,
} = require('../dist/persistence/RuntimePersistence.js')
const { InMemoryRuntimePersistence } = require('../dist/persistence/InMemoryRuntimePersistence.js')
const { PostgresRuntimePersistence } = require('../dist/persistence/PostgresRuntimePersistence.js')
const { readRuntimePostgresConfig } = require('../dist/persistence/RuntimePostgresConfig.js')

const time = '2026-01-01T00:00:00.000Z'
const later = '2026-01-01T00:00:01.000Z'
const execution = {
  executionId: 'execution-1',
  consumerReference: 'consumer-ref',
  operationReference: 'operation-ref',
  state: 'REQUEST_RECEIVED',
  createdAt: time,
}
const transition = {
  transitionId: 'transition-1',
  executionId: execution.executionId,
  fromState: 'REQUEST_RECEIVED',
  toState: 'UNTRUSTED_CONTEXT_RECEIVED',
  transitionResult: 'accepted',
  createdAt: later,
}
const evidence = {
  evidenceReferenceId: 'reference-1',
  executionId: execution.executionId,
  externalReference: 'external-ref',
  providerReference: 'provider-ref',
  verificationStatus: 'unverified',
  createdAt: later,
}
const audit = {
  auditId: 'audit-1',
  executionId: execution.executionId,
  eventType: 'execution-started',
  createdAt: later,
}

function isFailure(reason) {
  return (error) => error instanceof RuntimePersistenceError && error.reason === reason
}

test('memory persistence applies transitions once and records only operational references', async () => {
  const store = new InMemoryRuntimePersistence()
  await store.createExecution(execution)
  await store.recordTransition({ ...transition, transitionId: 'rejected', transitionResult: 'rejected' })
  assert.equal(store.getExecution(execution.executionId).state, 'REQUEST_RECEIVED')
  await store.recordTransition(transition)
  await store.recordEvidenceReference(evidence)
  await store.recordAudit(audit)
  assert.equal(store.getExecution(execution.executionId).state, 'UNTRUSTED_CONTEXT_RECEIVED')
  await assert.rejects(store.recordTransition(transition), isFailure('conflict'))
  await assert.rejects(store.createExecution(execution), isFailure('conflict'))
  await assert.rejects(store.recordAudit(audit), isFailure('conflict'))
  await assert.rejects(store.recordEvidenceReference({ ...evidence, executionId: 'missing' }), isFailure('conflict'))
})

test('both implementations reject extra identity, evidence, claimed verification and invalid transitions', async () => {
  let queries = 0
  const stores = [
    new InMemoryRuntimePersistence(),
    new PostgresRuntimePersistence({ query: async () => { queries++; return { rowCount: 1 } } }),
  ]
  for (const store of stores) {
    await assert.rejects(store.createExecution({ ...execution, identity: { id: 'master' } }), isFailure('invalid_record'))
    await assert.rejects(store.recordEvidenceReference({ ...evidence, evidence: { verified: true } }), isFailure('invalid_record'))
    await assert.rejects(store.recordEvidenceReference({ ...evidence, verificationStatus: 'verified' }), isFailure('invalid_record'))
    await assert.rejects(store.recordAudit({ ...audit, eventMetadata: { token: 'secret' } }), isFailure('invalid_record'))
    await assert.rejects(store.recordTransition({ ...transition, toState: 'EXECUTION_ALLOWED' }), isFailure('invalid_record'))
    await assert.rejects(store.createExecution({ ...execution, createdAt: '2026-02-30T00:00:00Z' }), isFailure('invalid_record'))
    const inherited = Object.create({ identity: 'master' })
    Object.assign(inherited, execution)
    await assert.rejects(store.createExecution(inherited), isFailure('invalid_record'))
  }
  assert.equal(queries, 0)
})

test('PostgreSQL adapter parameterizes all records and binds transitions atomically', async () => {
  const calls = []
  const store = new PostgresRuntimePersistence({
    query: async (sql, values) => { calls.push({ sql, values }); return { rowCount: 1 } },
  })
  await store.createExecution(execution)
  await store.recordTransition(transition)
  await store.recordTransition({ ...transition, transitionId: 'rejected', transitionResult: 'rejected' })
  await store.recordEvidenceReference(evidence)
  await store.recordAudit(audit)
  assert.equal(calls.length, 5)
  assert.match(calls[0].sql, /runtime\.runtime_executions/)
  assert.match(calls[1].sql, /WITH updated AS[\s\S]*UPDATE runtime\.runtime_executions[\s\S]*INSERT INTO runtime\.runtime_state_transitions/)
  assert.match(calls[2].sql, /FOR UPDATE[\s\S]*INSERT INTO runtime\.runtime_state_transitions/)
  assert.match(calls[3].sql, /runtime\.runtime_evidence_references/)
  assert.match(calls[4].sql, /'\{\}'::jsonb/)
  assert.deepEqual(calls[3].values, Object.values(evidence))
  assert.ok(calls.every(({ sql }) => !sql.includes('consumer-ref') && !sql.includes('external-ref')))
})

test('unavailable persistence or a stale transition blocks a critical operation', async () => {
  let executed = false
  const failed = new PostgresRuntimePersistence({
    query: async () => { throw new Error('database unavailable') },
  })
  for (const persist of [
    () => failed.createExecution(execution),
    () => failed.recordTransition(transition),
    () => failed.recordEvidenceReference(evidence),
    () => failed.recordAudit(audit),
  ]) {
    await assert.rejects(
      persistBeforeOperation(persist, async () => { executed = true }),
      isFailure('unavailable'),
    )
  }
  const stale = new PostgresRuntimePersistence({ query: async () => ({ rowCount: 0 }) })
  await assert.rejects(
    persistBeforeOperation(() => stale.recordTransition(transition), async () => { executed = true }),
    isFailure('conflict'),
  )
  assert.equal(executed, false)
})

test('configuration is explicit, mutually exclusive and does not connect', () => {
  assert.throws(() => readRuntimePostgresConfig({}), isFailure('invalid_configuration'))
  assert.throws(
    () => readRuntimePostgresConfig({ RUNTIME_DATABASE_URL: 'postgresql://test', RUNTIME_DATABASE_HOST: 'test' }),
    isFailure('invalid_configuration'),
  )
  assert.throws(
    () => readRuntimePostgresConfig({
      RUNTIME_DATABASE_HOST: 'test',
      RUNTIME_DATABASE_PORT: '70000',
      RUNTIME_DATABASE_NAME: 'test',
      RUNTIME_DATABASE_USER: 'test',
    }),
    isFailure('invalid_configuration'),
  )
  assert.deepEqual(readRuntimePostgresConfig({
    RUNTIME_DATABASE_HOST: 'test',
    RUNTIME_DATABASE_PORT: '5432',
    RUNTIME_DATABASE_NAME: 'test',
    RUNTIME_DATABASE_USER: 'test',
  }), { host: 'test', port: 5432, database: 'test', user: 'test' })
})
