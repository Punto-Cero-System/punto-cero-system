const {test} = require('node:test')
const assert = require('node:assert/strict')
const {CoreCanonicalIdentityResolver} = require('../dist/adapters/session/CoreCanonicalIdentityResolver')

test('canonical resolver binds response to verified native session', async () => {
  const request = {requestId:'req-a', source:'one', token:'test.token.signature',
    nativePrincipalReference:'native-a', sessionReference:'session-a'}
  let response = {status:200, contentType:'application/json', body:JSON.stringify({
    status:'resolved', principalReference:'canonical-a',
    nativePrincipalReference:'native-a', sessionReference:'session-a'})}
  let calls = 0
  const transport = {async post(url, headers, signal) {
    calls++
    assert.equal(url,'https://core.example/internal/v1/identity/canonical')
    assert.equal(headers.Authorization,'Bearer test.token.signature')
    assert.equal(headers['X-Request-ID'],'req-a')
    assert.equal(headers['Content-Length'],'0')
    assert.ok(signal instanceof AbortSignal)
    return response
  }}
  const resolver = new CoreCanonicalIdentityResolver('https://core.example',transport)
  assert.equal((await resolver.resolve(request)).principalReference,'canonical-a')
  assert.equal((await resolver.resolve({...request,sessionReference:'other'})).status,'unavailable')
  assert.equal((await resolver.resolve({...request,nativePrincipalReference:'other'})).status,'unavailable')
  response = {...response,status:401}
  assert.equal((await resolver.resolve(request)).status,'rejected')
  response = {...response,status:503}
  assert.equal((await resolver.resolve(request)).status,'unavailable')
  const before = calls
  assert.equal((await new CoreCanonicalIdentityResolver('http://core.example',transport).resolve(request)).status,'unavailable')
  assert.equal(calls,before)
})
