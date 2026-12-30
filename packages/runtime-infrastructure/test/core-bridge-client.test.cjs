const assert = require('node:assert/strict')
const { test } = require('node:test')
const { CoreBridgeClient } = require('../dist/adapters/core-bridge/CoreBridgeClient.js')

const config = { CORE_BRIDGE_URL: 'https://bridge.example.test' }

function transport(responses, calls = []) {
  return {
    async post(url, body, signal) {
      calls.push({ url, body: JSON.parse(body), signal })
      const response = responses.shift()
      return { status: 200, contentType: 'application/json', body: JSON.stringify(response) }
    },
  }
}

test('bridge client sends only permitted fields and preserves Core results', async () => {
  const calls = []
  const evidence = { identifier: 'evidence-1' }
  const responses = [
    { status: 'FOUND', found: true, state: 'identified', identity_reference: 'i', consumer_reference: 'c' },
    { status: 'NOT_FOUND', found: false, state: 'unknown', consumer_reference: 'c' },
    { status: 'FOUND', found: true, state: 'resolved', evaluation_date: '2026-01-01', evaluation_context: 'ctx' },
    { status: 'FOUND', found: true, state: 'active', decision: 'resolved', capability_reference: 'cap', context_reference: 'ctx' },
    { status: 'FOUND', found: true, state: 'active', membership: null },
    { status: 'FORBIDDEN', reference: evidence, evidence: null },
  ]
  const expected = [...responses]
  const client = new CoreBridgeClient(config, transport(responses, calls))
  const results = [
    await client.resolveIdentity('c', 'i'),
    await client.validateConsumer('c'),
    await client.evaluateLicense('l', '2026-01-01', 'ctx'),
    await client.resolveCapability('cap', 'ctx'),
    await client.resolveWorkspace('w', 'i'),
    await client.getEvidence('evidence-1'),
  ]
  assert.deepEqual(results, expected.map((response) => ({ status: response.status, response })))
  assert.deepEqual(calls.map(({ url, body }) => [new URL(url).pathname, body]), [
    ['/internal/v1/identity/resolve', { consumer_reference: 'c', identity_reference: 'i' }],
    ['/internal/v1/consumer/validate', { consumer_reference: 'c' }],
    ['/internal/v1/license/evaluate', { license_reference: 'l', evaluation_date: '2026-01-01', evaluation_context: 'ctx' }],
    ['/internal/v1/capability/resolve', { capability_reference: 'cap', context_reference: 'ctx' }],
    ['/internal/v1/workspace/resolve', { workspace_reference: 'w', identity_reference: 'i' }],
    ['/internal/v1/evidence/get', { identifier: 'evidence-1' }],
  ])
})

test('without an authenticated transport or an approved URL the client does not send', async () => {
  assert.deepEqual(await new CoreBridgeClient(config).validateConsumer('c'), {
    status: 'UNAVAILABLE',
    code: 'CORE_BRIDGE_TRANSPORT_UNAVAILABLE',
    reason: 'transport_not_configured',
  })
  assert.deepEqual(await new CoreBridgeClient({}).validateConsumer('c'), {
    status: 'UNAVAILABLE',
    code: 'CORE_BRIDGE_TRANSPORT_UNAVAILABLE',
    reason: 'transport_not_configured',
  })
  let calls = 0
  const fake = { post: async () => { calls++; throw new Error('must not send') } }
  for (const url of [undefined, 'http://bridge.example.test', 'https://user:pass@bridge.example.test', 'https://bridge.example.test/path']) {
    assert.equal((await new CoreBridgeClient({ CORE_BRIDGE_URL: url }, fake).validateConsumer('c')).status, 'UNAVAILABLE')
  }
  assert.equal(calls, 0)
})

test('transport identity failures remain explicitly unavailable', async () => {
  for (const reason of ['missing_service_identity', 'missing_server_verification', 'transport_not_configured']) {
    const client = new CoreBridgeClient(config, {
      post: async () => ({ status: 'CORE_BRIDGE_TRANSPORT_UNAVAILABLE', reason }),
    })
    assert.deepEqual(await client.validateConsumer('c'), {
      status: 'UNAVAILABLE',
      code: 'CORE_BRIDGE_TRANSPORT_UNAVAILABLE',
      reason,
    })
  }
  const invalid = new CoreBridgeClient(config, {
    post: async () => ({ status: 'CORE_BRIDGE_TRANSPORT_UNAVAILABLE', reason: 'unknown' }),
  })
  assert.deepEqual(await invalid.validateConsumer('c'), {
    status: 'UNAVAILABLE',
    reason: 'invalid_bridge_response',
  })
})

test('unavailable, malformed, mismatched and failed responses fail closed', async () => {
  const cases = [
    { status: 'UNAVAILABLE', reason: 'CORE_AUTHORITY_UNAVAILABLE' },
    { status: 'FOUND', found: false, state: 'active', membership: null },
    { status: 'FOUND', reference: { identifier: 'other' }, evidence: {} },
    { status: 'FOUND', reference: { identifier: 'evidence-1' }, evidence: null },
    { status: 'unexpected' },
  ]
  const client = new CoreBridgeClient(config, transport(cases))
  assert.equal((await client.resolveWorkspace('w')).status, 'UNAVAILABLE')
  assert.equal((await client.resolveWorkspace('w')).status, 'UNAVAILABLE')
  assert.equal((await client.getEvidence('evidence-1')).status, 'UNAVAILABLE')
  assert.equal((await client.getEvidence('evidence-1')).status, 'UNAVAILABLE')
  assert.equal((await client.getEvidence('evidence-1')).status, 'UNAVAILABLE')
  const rejected = new CoreBridgeClient(config, { post: async () => { throw new Error('connection refused') } })
  assert.equal((await rejected.validateConsumer('c')).reason, 'bridge_transport_unavailable')
  const invalidJson = new CoreBridgeClient(config, { post: async () => ({ status: 200, contentType: 'application/json', body: '{' }) })
  assert.equal((await invalidJson.validateConsumer('c')).reason, 'invalid_bridge_response')
  assert.equal((await rejected.validateConsumer('')).reason, 'invalid_request')
})

test('preserves opaque evidence and fails closed on invalid HTTP responses', async () => {
  const found = { status: 'FOUND', reference: { identifier: 'evidence-1' }, evidence: 'opaque' }
  const missing = { status: 'NOT_FOUND', reference: { identifier: 'evidence-1' }, evidence: null }
  const client = new CoreBridgeClient(config, transport([found, missing]))
  assert.deepEqual(await client.getEvidence('evidence-1'), { status: 'FOUND', response: found })
  assert.deepEqual(await client.getEvidence('evidence-1'), { status: 'NOT_FOUND', response: missing })

  for (const result of [
    { status: 503, contentType: 'application/json', body: '{}' },
    { status: 200, contentType: 'text/plain', body: '{}' },
    { status: 200, contentType: 'application/json', body: 'é'.repeat(32769) },
  ]) {
    const invalid = new CoreBridgeClient(config, { post: async () => result })
    assert.equal((await invalid.getEvidence('evidence-1')).status, 'UNAVAILABLE')
  }
})

test('an unresponsive transport times out and is aborted', async () => {
  let signal
  const client = new CoreBridgeClient(config, {
    post: async (_url, _body, requestSignal) => {
      signal = requestSignal
      return new Promise(() => {})
    },
  })
  const result = await client.getEvidence('evidence-1')
  assert.equal(result.reason, 'bridge_timeout')
  assert.equal(signal.aborted, true)
})


test('positive identity responses must match both requested references', async () => {
  const valid = { status: 'FOUND', found: true, state: 'identified', identity_reference: 'i', consumer_reference: 'c' }
  const client = new CoreBridgeClient(config, transport([
    { ...valid, identity_reference: 'other' },
    { ...valid, identity_reference: null },
    { ...valid, consumer_reference: 'other' },
    valid,
  ]))
  for (let index = 0; index < 3; index++) {
    assert.deepEqual(await client.resolveIdentity('c', 'i'), {
      status: 'UNAVAILABLE', reason: 'invalid_bridge_response',
    })
  }
  assert.deepEqual(await client.resolveIdentity('c', 'i'), { status: 'FOUND', response: valid })
})
