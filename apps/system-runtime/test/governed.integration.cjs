const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const https = require('node:https')
const runtime = require('../dist/main')
const { getRuntimeComposition } = require('../dist/runtime-composition')
const mode = value => fs.writeFileSync(process.env.TEST_MODE_PATH, value)

test('Core 02 governed listener and L2 over mutual TLS with isolated test providers', async t => {
  const origin = process.env.CORE_BRIDGE_URL
  assert.match(origin, /^https:\/\/127\.0\.0\.1:\d+$/)
  await assert.rejects(new Promise((resolve, reject) => {
    https.get(origin + '/health/ready', {
      ca: fs.readFileSync(process.env.CORE_TLS_CA_FILE), servername: 'localhost',
    }, resolve).on('error', reject)
  }))
  await runtime.start({ port: 39497, host: '127.0.0.1' })
  t.after(() => runtime.stop())
  const health = async () => {
    const response = await fetch('http://127.0.0.1:39497/health/ready')
    assert.equal(response.status, 503)
    const { gates } = await response.json()
    assert.equal(gates.trust, false)
    assert.equal(gates.persistence, Boolean(process.env.TEST_PG_SOCKET))
    assert.equal(Object.values(gates).filter(Boolean).length, Number(gates.coreEndpoint) + Number(gates.persistence))
    return gates.coreEndpoint
  }
  assert.equal(await health(), true)
  const { governed, coreClient } = getRuntimeComposition()
  const q = governed.queries
  const operation = JSON.parse(process.env.TEST_OPERATION)
  const rejected = await fetch('http://127.0.0.1:39497/runtime/execute', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ requestId: 'untrusted', consumerId: operation.referencia_consumidor,
      principalReference: 'untrusted', credentialReference: operation.referencia_consumidor,
      integrationMetadata: { integrationVersion: '1' }, initialContext: {},
      operation: { kind: 'core-execution', request: { requestId: 'untrusted',
        consumerId: operation.referencia_consumidor, timestamp: new Date().toISOString(), payload: operation } } }),
  })
  assert.equal(rejected.status, 503)
  const consumer = operation.referencia_consumidor
  const identity = operation.referencia_identidad
  assert.equal((await q.validateConsumer(consumer)).status, 'FOUND')
  assert.equal((await q.resolveIdentity(consumer, identity)).response.state, 'IDENTIFIED')
  assert.equal((await q.resolveWorkspace('w')).status, 'FOUND')
  assert.equal((await q.resolveWorkspace('other')).status, 'UNAVAILABLE')
  const today = new Date().toISOString().slice(0, 10)
  assert.equal((await q.evaluateLicense('l', today)).response.state, 'resolved')
  assert.equal((await q.resolveCapability(operation.capacidad)).response.decision, 'resolved')
  assert.equal((await q.resolveCapability('other')).status, 'UNAVAILABLE')
  // Exercise the actual L2 outbound client, never grant public HTTP admission.
  const result = await coreClient.executeCore(operation)
  assert.equal(result.capacidad.outcome, 'resolved')
  const fixtureAuth = 'Bearer fixture.session.proof' // Isolated synthetic providers only.
  const fixtureRequestId = operation.solicitud.referencia
  assert.equal(await governed.verifyEvidence(result, fixtureAuth, fixtureRequestId), true)
  assert.equal(await governed.verifyEvidence({ ...result, referencia_ejecucion: 'other' }, fixtureAuth, fixtureRequestId), false)
  if (process.env.TEST_PG_SOCKET) {
    const { openPersistence } = require('../dist/postgres')
    const { RuntimePersistenceSession } = require('punto-cero-runtime-application/dist/orchestration/RuntimePersistenceSession')
    const db = openPersistence(process.env)
    t.after(() => db.close())
    const session = new RuntimePersistenceSession(db.port)
    await session.start(consumer, 'core-execution')
    await session.storeCoreReferences(result)
    const reader = new (require('pg').Client)({ host: process.env.TEST_PG_SOCKET,
      user: process.env.RUNTIME_DATABASE_USER, database: 'postgres' })
    await reader.connect()
    t.after(() => reader.end())
    const { rows } = await reader.query(
      `SELECT external_reference FROM runtime.runtime_evidence_references
       JOIN runtime.runtime_executions USING(execution_id)
       WHERE provider_reference=$1 AND consumer_reference=$2`, [result.referencia_ejecucion, consumer])
    assert.deepEqual(rows.map(row => row.external_reference).sort(),
      result.constancias.map(item => item.evidencia.identificador).sort())
  }
  mode('forbidden')
  assert.equal(await governed.verifyEvidence(result, fixtureAuth, fixtureRequestId), false)
  for (const state of ['expired', 'revoked', 'tenant', 'license']) {
    mode(state)
    await assert.rejects(coreClient.executeCore(operation), error => error.status === 503)
  }
  mode('denied')
  assert.equal((await q.resolveCapability(operation.capacidad)).status, 'UNAVAILABLE')
  mode('untrusted')
  await assert.rejects(coreClient.executeCore(operation), error => error.status === 403)
  assert.equal(await health(), false)
  mode('down')
  assert.equal(await health(), false)
  assert.equal((await q.validateConsumer(consumer)).status, 'UNAVAILABLE')
  mode('normal')
  assert.equal(await health(), true)
})
