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

const {InFlightByKey} = require('../dist/execution-capacity')
test('a 50-request burst bounds remote readiness work before dispatch', async () => {
  const slots = new ExecutionCapacity(5, 1000)
  let active = 0, maximum = 0, probes = 0
  let release
  const barrier = new Promise(resolve => { release = resolve })
  const requests = Array.from({length:50}, async () => {
    if (!(await slots.acquire())) return 429
    try {
      active++; maximum = Math.max(active, maximum); probes++
      await barrier
      active--
      return 200
    } finally { slots.release() }
  })
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(probes,5)
  release()
  const statuses = await Promise.all(requests)
  assert.equal(statuses.filter(s=>s===200).length,10)
  assert.equal(statuses.filter(s=>s===429).length,40)
  assert.equal(maximum,5)
})
test('readiness shares only in-flight work for the same composition and never a cached verdict', async () => {
  const single = new InFlightByKey()
  const key = {}, other = {}
  let calls = 0, release
  const wait = new Promise(resolve => { release = resolve })
  const first = single.run(key, async()=>{calls++; await wait; return true})
  const repeated = Array.from({length:50},()=>single.run(key,async()=>{calls++;return false}))
  assert.ok(repeated.every(p=>p===first))
  assert.equal(await single.run(other,async()=>{calls++;return false}),false)
  release()
  assert.ok((await Promise.all(repeated)).every(Boolean))
  assert.equal(calls,2)
  assert.equal(await single.run(key,async()=>{calls++;return false}),false)
  assert.equal(calls,3)
  await assert.rejects(single.run(key,async()=>{throw Error('probe failure')}))
  assert.equal(await single.run(key,async()=>true),true)
})
