// Explicit opt-in against an isolated, pre-provisioned test database only.
const assert = require('node:assert/strict')
const test = require('node:test')
const { randomUUID } = require('node:crypto')
const { Client } = require('pg')
const { openPersistence } = require('../dist/postgres')
const { initializeRuntimeComposition, shutdownRuntimeComposition, refreshReadiness } = require('../dist/runtime-composition')

test('PostgreSQL probe rolls back, committed history survives reconnect and conflicts fail closed', async t => {
  const env = process.env
  assert.equal(env.CORE_HTTP_ENVIRONMENT, 'test')
  assert.ok(env.RUNTIME_DATABASE_HOST?.startsWith('/'))
  assert.equal(env.CORE_HTTP_ENDPOINT, undefined)
  const config = { host: env.RUNTIME_DATABASE_HOST, port: Number(env.RUNTIME_DATABASE_PORT),
    user: env.RUNTIME_DATABASE_USER, database: env.RUNTIME_DATABASE_NAME }
  const reader = new Client(config)
  await reader.connect()
  t.after(() => reader.end())
  const count = async () => (await reader.query('SELECT count(*) FROM runtime.runtime_executions')).rows[0].count
  const before = await count()
  try {
    const composition = await initializeRuntimeComposition()
    assert.equal(composition.gates.persistence, true)
    assert.equal((await refreshReadiness()).ready, false)
    assert.equal(await count(), before)
  } finally {
    await shutdownRuntimeComposition()
  }

  const db = openPersistence(env)
  const executionId = randomUUID()
  const createdAt = new Date().toISOString()
  const record = { executionId, createdAt, state: 'REQUEST_RECEIVED',
    consumerReference: 'integration', operationReference: 'test' }
  try {
    await db.port.createExecution(record)
    await assert.rejects(db.port.createExecution(record))
    const transition = { executionId, createdAt, transitionId: randomUUID(),
      fromState: record.state, toState: 'UNTRUSTED_CONTEXT_RECEIVED', transitionResult: 'accepted' }
    await db.port.recordTransition(transition)
    await assert.rejects(db.port.recordTransition({ ...transition, transitionId: randomUUID() }))
    await db.port.appendAudit({ executionId, createdAt, auditId: randomUUID(), eventType: 'request_received' })
    await db.port.storeEvidenceReference({ executionId, createdAt, evidenceReferenceId: randomUUID(),
      externalReference: executionId, providerReference: 'integration', verificationStatus: 'unavailable' })
  } finally {
    await db.close()
  }
  await assert.rejects(db.port.createExecution({ ...record, executionId: randomUUID() }))
  const recovered = new Client(config)
  await recovered.connect()
  t.after(() => recovered.end())
  const result = await recovered.query(
    `SELECT state, verification_status FROM runtime.runtime_executions
     JOIN runtime.runtime_state_transitions USING (execution_id)
     JOIN runtime.runtime_audit_records USING (execution_id)
     JOIN runtime.runtime_evidence_references USING (execution_id)
     WHERE execution_id=$1`, [executionId])
  assert.deepEqual(result.rows, [{ state: 'UNTRUSTED_CONTEXT_RECEIVED', verification_status: 'unavailable' }])
  const offline = openPersistence({ ...env, RUNTIME_DATABASE_HOST: config.host + '/missing' })
  try {
    assert.equal(await offline.verify(), false)
    await assert.rejects(offline.port.createExecution(record))
  } finally {
    await offline.close()
  }
})
