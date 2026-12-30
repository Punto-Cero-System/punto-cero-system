const test = require('node:test')
const assert = require('node:assert/strict')
const { createServer } = require('node:net')
const { start, stop } = require('../dist/main')
const { getRuntimeComposition } = require('../dist/runtime-composition')

test('identity diagnostic rejects invalid requests and projects verified identity only', async () => {
  const probe = createServer()
  await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve))
  const port = probe.address().port
  await new Promise(resolve => probe.close(resolve))
  process.env.CORE_HTTP_ENVIRONMENT = 'development'
  delete process.env.RUNTIME_IDENTITY_DIAGNOSTIC
  await start({ port, host: '127.0.0.1' })
  const url = 'http://127.0.0.1:' + port + '/runtime/identity/resolve'
  const headers = { Authorization: 'Bearer fixture', 'X-Request-ID': 'test-1' }
  const call = (h = headers) => fetch(url, { method: 'POST', headers: h })
  try {
    assert.equal((await call()).status, 404)
    process.env.RUNTIME_IDENTITY_DIAGNOSTIC = 'true'
    assert.equal((await call({})).status, 400)
    assert.equal((await call()).status, 503)
    const composition = getRuntimeComposition()
    composition.resolveOneSession = async () => ({ status: 'rejected' })
    assert.equal((await call()).status, 401)
    composition.resolveOneSession = async () => ({ status: 'verified',
      principalReference: 'fixture-principal', sessionReference: 'fixture-session',
      expiresAt: new Date(Date.now() + 60000).toISOString() })
    const response = await call()
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    const body = await response.json()
    assert.equal(body.principalReference, 'fixture-principal')
    assert.equal(body.sessionReference, 'fixture-session')
    assert.equal(body.token, undefined)
    assert.equal(body.capabilities, undefined)
    process.env.CORE_HTTP_ENVIRONMENT = 'production'
    assert.equal((await call()).status, 404)
  } finally {
    await stop()
    delete process.env.RUNTIME_IDENTITY_DIAGNOSTIC
    delete process.env.CORE_HTTP_ENVIRONMENT
  }
})
