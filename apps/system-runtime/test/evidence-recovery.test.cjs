const {test} = require('node:test')
const assert = require('node:assert/strict')
const {confirmEvidence} = require('../dist/governed-core')
const timeout = {status:'UNAVAILABLE', reason:'bridge_timeout'}
test('repeats only the same scoped evidence read once on timeout', async () => {
  const seen = []
  const result = await confirmEvidence(async id => {
    seen.push(id)
    return seen.length === 1 ? timeout : {status:'FOUND'}
  }, 'e1', Date.now()+10000)
  assert.equal(result.status,'FOUND')
  assert.deepEqual(seen,['e1','e1'])
})
test('bounded failure and no retries on missing, revoked, malformed or expired budget', async () => {
  for (const [outcome,budget,count] of [[timeout,10000,2],[timeout,0,1],
    [{status:'NOT_FOUND'},10000,1],[{status:'UNAVAILABLE',reason:'invalid_bridge_response'},10000,1],
    [{status:'DENIED'},10000,1]]) {
    let calls = 0
    assert.equal(await confirmEvidence(async () => { calls++; return outcome },'e1',Date.now()+budget),outcome)
    assert.equal(calls,count)
  }
})
const {ExecutionCapacity} = require('../dist/execution-capacity')
test('capacity transfers a slot once and expires stale waiters', async () => {
  const slots = new ExecutionCapacity(1, 25)
  assert.equal(await slots.acquire(),true)
  const next = slots.acquire()
  assert.equal(await slots.acquire(),false)
  slots.release()
  assert.equal(await next,true)
  assert.equal(await slots.acquire(),false)
  slots.release()
  assert.equal(await slots.acquire(),true)
  slots.release()
})
