const assert = require('node:assert/strict')
const { test } = require('node:test')
const { CoreClientEvidenceProvider } = require('../dist/index.js')

const reference = {
  requestId: 'request',
  executionId: 'execution',
  consumerId: 'consumer',
  operation: 'operation',
  timestamp: '2026-12-05T12:30:00Z',
}

test('a valid execution reference remains unavailable without a Core evidence endpoint', async () => {
  const provider = new CoreClientEvidenceProvider({ status: 'connected' }, 'unused')
  assert.deepEqual(await provider.getEvidenceReference(reference), {
    status: 'unavailable', reason: 'core_evidence_endpoint_unavailable',
  })
  assert.equal((await provider.getEvidenceReference({
    ...reference, timestamp: '2024-02-29T12:30:00+05:30',
  })).status, 'unavailable')
})

test('execution references reject missing, malformed, or asserted evidence fields', async () => {
  const provider = new CoreClientEvidenceProvider({ status: 'connected' }, 'unused')
  for (const field of ['requestId', 'executionId', 'consumerId', 'operation', 'timestamp']) {
    assert.deepEqual(await provider.getEvidenceReference({ ...reference, [field]: '' }), {
      status: 'rejected', reason: 'invalid_execution_reference',
    })
  }
  for (const timestamp of ['2026-02-29T12:30:00Z', '2026-01-01', '2026-01-01T25:00:00Z']) {
    assert.equal((await provider.getEvidenceReference({ ...reference, timestamp })).status, 'rejected')
  }
  assert.equal((await provider.getEvidenceReference({ ...reference, verified: true })).status, 'rejected')
  assert.equal((await provider.getEvidenceReference(Object.create(reference))).status, 'rejected')
})

test('a disconnected Core client remains unavailable', async () => {
  const provider = new CoreClientEvidenceProvider({ status: 'disconnected' }, 'unused')
  assert.deepEqual(await provider.getEvidenceReference(reference), {
    status: 'unavailable', reason: 'core_client_disconnected',
  })
})
