const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createServer } = require('node:net')
const { start, stop } = require('../dist/main')
const { getRuntimeComposition } = require('../dist/runtime-composition')

test('workspace diagnostic resolves membership without granting admission', async () => {
  const probe = createServer()
  await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve))
  const port = probe.address().port
  await new Promise(resolve => probe.close(resolve))
  process.env.CORE_HTTP_ENVIRONMENT = 'development'
  delete process.env.RUNTIME_WORKSPACE_DIAGNOSTIC
  await start({port,host:'127.0.0.1'})
  const url = 'http://127.0.0.1:'+port+'/runtime/workspace/resolve'
  const headers = {Authorization:'Bearer a.b.c','X-Request-ID':'req-a','X-Workspace-Reference':'ws-a'}
  const call = (h=headers) => fetch(url,{method:'POST',headers:h})
  try {
    assert.equal((await call()).status,404)
    process.env.RUNTIME_WORKSPACE_DIAGNOSTIC='true'
    assert.equal((await call({})).status,400)
    assert.equal((await call()).status,503)
    const composition = getRuntimeComposition()
    composition.resolveOneSession = async () => ({status:'verified',principalReference:'p-a',sessionReference:'s-a'})
    let member = true
    composition.governed = {sessionQueries(auth,id) {
      assert.equal(auth,headers.Authorization)
      assert.equal(id,'req-a')
      return {async resolveWorkspace(ws,p) {
        assert.equal(ws,'ws-a')
        assert.equal(p,'p-a')
        return {status:'FOUND',response:{found:true,state:'active',membership:{found:member,state:'active'}}}
      }}
    }}
    const response = await call()
    assert.equal(response.status,200)
    assert.equal(response.headers.get('cache-control'),'no-store')
    const body = await response.json()
    assert.equal(body.workspaceReference,'ws-a')
    assert.equal(body.admissionGranted,false)
    assert.equal(body.token,undefined)
    member=false
    assert.equal((await call()).status,403)
    process.env.CORE_HTTP_ENVIRONMENT='production'
    assert.equal((await call()).status,404)
  } finally {
    await stop()
    delete process.env.RUNTIME_WORKSPACE_DIAGNOSTIC
    delete process.env.CORE_HTTP_ENVIRONMENT
  }
})
