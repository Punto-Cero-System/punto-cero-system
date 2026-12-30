const { test } = require('node:test')
const assert = require('node:assert/strict')
const { OneNativeSessionClient } = require('../dist/adapters/session/OneNativeSessionClient.js')

test('One native session client binds responses and fails closed', async (t) => {
  const reference = 'a'.repeat(64)
  const client = new OneNativeSessionClient('https://one.example.org', 'x'.repeat(32))
  const facts = { source: 'one', session_reference: reference,
    native_principal_reference: 'native-user',
    issued_at: new Date(Date.now() - 60000).toISOString(),
    expires_at: new Date(Date.now() + 60000).toISOString() }
  let status = 200, payload = facts
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(String(url), 'https://one.example.org/api/auth/internal/session/verify')
    assert.equal(options.redirect, 'error')
    assert.equal(options.headers.Authorization, 'Bearer test-token')
    return new Response(JSON.stringify(payload), { status, headers: {'content-type':'application/json'} })
  })
  const verified = await client.verify('test-token', reference)
  assert.equal(verified.status, 'verified')
  assert.equal(verified.facts.nativePrincipalReference, 'native-user')
  payload = {...facts, session_reference: 'b'.repeat(64)}
  assert.equal((await client.verify('test-token', reference)).status, 'unavailable')
  payload = {...facts, expires_at: new Date(Date.now() - 1000).toISOString()}
  assert.equal((await client.verify('test-token', reference)).status, 'rejected')
  status = 401
  assert.equal((await client.verify('test-token', reference)).status, 'rejected')
  status = 503
  assert.equal((await client.verify('test-token', reference)).status, 'unavailable')
  const before = fetch.mock.callCount()
  assert.equal((await new OneNativeSessionClient('http://one.example.org', 'x'.repeat(32)).verify('test-token', reference)).status, 'unavailable')
  assert.equal(fetch.mock.callCount(), before)
})
