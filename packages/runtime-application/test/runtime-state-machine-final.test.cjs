const assert = require('node:assert/strict')
const { test } = require('node:test')
const { RuntimeStateMachine } = require('../dist/orchestration/RuntimeStateMachine.js')
const { RuntimePersistenceSession } = require('../dist/orchestration/RuntimePersistenceSession.js')

test('a request without context cannot advance', async () => {
  const state = new RuntimeStateMachine()
  await assert.rejects(state.receiveContext(undefined), /context is missing/)
  await assert.rejects(state.validateAdmission({ status: 'admitted' }), /Invalid Runtime state transition/)
})

test('an unavailable authority cannot advance to admission', async () => {
  const state = new RuntimeStateMachine()
  await state.receiveContext({})
  assert.throws(() => state.resolveAuthorities({ status: 'unavailable' }, {}), /evidence is unavailable/)
  await assert.rejects(state.validateAdmission({ status: 'admitted' }), /Invalid Runtime state transition/)
})

test('a claimed resolution without an internal evidence receipt cannot admit', async () => {
  const state = new RuntimeStateMachine()
  await state.receiveContext({})
  assert.throws(() => state.resolveAuthorities({ status: 'resolved' }, {}), /evidence is unavailable/)
  await assert.rejects(state.validateAdmission({ status: 'admitted' }), /Invalid Runtime state transition/)
})

test('execution cannot precede admission', async () => {
  const state = new RuntimeStateMachine()
  await state.receiveContext({})
  await assert.rejects(state.allowExecution({ valid: true }), /Invalid Runtime state transition/)
})

test('a failed persistence write prevents retries within the same session', async () => {
  let attempts = 0
  const session = new RuntimePersistenceSession({
    createExecution: async () => {},
    appendAudit: async () => {},
    recordTransition: async () => { attempts++; throw new Error('unknown outcome') },
    storeEvidenceReference: async () => {},
  })
  await session.start('consumer', 'operation')
  await assert.rejects(session.transition('REQUEST_RECEIVED', 'UNTRUSTED_CONTEXT_RECEIVED'), /persistence failed/)
  await assert.rejects(session.transition('REQUEST_RECEIVED', 'UNTRUSTED_CONTEXT_RECEIVED'), /session is not available/)
  assert.equal(attempts, 1)
})
