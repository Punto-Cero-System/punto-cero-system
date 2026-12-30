const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createSessionWorkspaceQuery } = require('../dist/session-workspace-query')

for (const scenario of ['valid','revoked','foreign','unavailable','changed-session']) {
  test('workspace query: '+scenario, async () => {
    let calls = 0
    const session = {status:'verified',principalReference:'principal-a',sessionReference:'session-a'}
    const resolve = async () => {
      calls++
      if (scenario === 'revoked') return {status:'rejected'}
      if (scenario === 'changed-session' && calls === 2) return {...session,sessionReference:'session-b'}
      return session
    }
    const core = {sessionQueries(auth,id) {
      assert.equal(auth,'Bearer a.b.c')
      assert.equal(id,'req-a')
      return {async resolveWorkspace(workspace,principal) {
        assert.equal(workspace,'ws-a')
        assert.equal(principal,'principal-a')
        if (scenario === 'unavailable') return {status:'UNAVAILABLE'}
        return {status:'FOUND',response:{found:true,state:'active',membership:{found:scenario !== 'foreign',state:'active'}}}
      }}
    }}
    const result = await createSessionWorkspaceQuery(resolve,core)('Bearer a.b.c','req-a','ws-a')
    assert.equal(result.status, scenario === 'valid' ? 'resolved' :
      ['unavailable','changed-session'].includes(scenario) ? 'unavailable' : 'rejected')
    assert.equal(calls, ['valid','changed-session'].includes(scenario) ? 2 : 1)
  })
}
