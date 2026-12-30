const assert = require('node:assert/strict')
const { test } = require('node:test')
const { createRuntimeConsumerEntry } = require('./fixtures/runtime-persistence.cjs')
const { evidenceDependencies } = require('./fixtures/core-evidence.cjs')

const { MemorySessionRepository } = require('../dist/adapters/session/MemorySessionRepository.js')
const { SessionService } = require('../dist/adapters/session/SessionService.js')
const { SessionAuthority } = require('../dist/adapters/session/SessionAuthority.js')
const { createAuthorities } = require('../dist/index.js')
const {
  AuthorityOrchestrator,
  ConsumerTrustValidationError,
} = require('../../runtime-application/dist/index.js')

const unavailable = { status: 'unavailable', reason: 'authority-unavailable' }
const record = { sessionReference: 'test-session', principalReference: 'test-principal' }
const trustedPrincipal = {
  consumerId: 'test-consumer',
  trustStatus: 'trusted',
  scopes: ['runtime.execute'],
  capabilities: [],
}
const request = {
  requestId: 'test-request',
  consumerId: 'test-consumer',
  principalReference: record.sessionReference,
  credentialReference: 'test-credential',
  integrationMetadata: { integrationVersion: 'test' },
  initialContext: {},
  operation: {
    kind: 'consumer-context',
    request: {
      requestId: 'test-request',
      consumerId: 'test-consumer',
      timestamp: '2026-01-01T00:00:00.000Z',
      payload: { consumerId: 'test-consumer' },
    },
  },
}

test('references and a session stored in memory cannot authenticate', async () => {
  const repository = new MemorySessionRepository([record])
  const service = new SessionService(repository)
  const authority = new SessionAuthority(service)
  assert.deepEqual(await service.findByReference(record.sessionReference), record)
  for (const reference of [record.sessionReference, record.principalReference, 'missing', '']) {
    assert.deepEqual(await authority.validate({ requestId: 'request', sessionReference: reference }), unavailable)
  }
  assert.deepEqual(await createAuthorities().session.validate({
    requestId: 'request',
    sessionReference: record.sessionReference,
  }), unavailable)
})

test('validation does not query session data without authenticated evidence', async () => {
  let lookups = 0
  const authority = new SessionAuthority(new SessionService({
    findByReference: async () => { lookups += 1; throw new Error('unexpected lookup') },
  }))
  assert.deepEqual(await authority.validate({ requestId: 'request', sessionReference: 'test-session' }), unavailable)
  assert.equal(lookups, 0)
})

test('session unavailable stops orchestration and admission with a stored session', async () => {
  const repository = new MemorySessionRepository([record])
  const authorities = createAuthorities()
  authorities.consumerTrust = { validate: async () => ({ status: 'resolved', resolution: trustedPrincipal }) }
  authorities.session = new SessionAuthority(new SessionService(repository))
  let identityCalls = 0
  authorities.identity = { resolve: async () => { identityCalls += 1; return unavailable } }
  const validator = { validate: async () => trustedPrincipal }
  const orchestrator = new AuthorityOrchestrator(authorities, validator, evidenceDependencies)
  const orchestration = await orchestrator.execute(request)
  assert.equal(orchestration.status, 'unavailable')
  assert.equal(orchestration.authority, 'session')
  assert.equal(orchestration.reason, 'authority-unavailable')
  assert.equal(orchestration.context.sessionReference, record.sessionReference)
  assert.equal(orchestration.context.sessionValidation, undefined)
  assert.equal(identityCalls, 0)

  let admissions = 0
  const entry = createRuntimeConsumerEntry({
    authorities,
    evidence: evidenceDependencies,
    adapters: {
      consumerRegistry: { getConsumer: async () => { throw new Error('unexpected consumer lookup') } },
      workspace: {
        resolveWorkspace: async () => { throw new Error('unexpected workspace lookup') },
        getWorkspaceContext: async () => { throw new Error('unexpected workspace lookup') },
      },
      provisioning: { resolveWorkspace: async () => { throw new Error('unexpected provisioning') } },
      capability: { resolveCapability: async () => { throw new Error('unexpected capability lookup') } },
      authorization: { evaluate: async () => { throw new Error('unexpected authorization') } },
      context: { getContextEnvelope: () => { throw new Error('unexpected context') } },
      license: { getLicense: async () => { throw new Error('unexpected license lookup') } },
    },
  }, {
    admitContext: async () => { admissions += 1; throw new Error('unexpected admission') },
  }, validator)
  entry.initialize()
  await assert.rejects(entry.execute(request), (error) =>
    error instanceof ConsumerTrustValidationError && error.code === 'unavailable'
  )
  assert.equal(admissions, 0)
  assert.equal(identityCalls, 0)
})


test('session validation binds verified evidence to request and stored principal', async () => {
  const evidence = { kind: 'test-only' }
  const expiresAt = new Date(Date.now() + 60000).toISOString()
  const verified = { status: 'verified', ...record, expiresAt }
  let result = verified
  const authority = new SessionAuthority(new SessionService(
    new MemorySessionRepository([record]),
    { verify: async (input) => {
      assert.deepEqual(input, { requestId: 'request', sessionReference: record.sessionReference, evidence })
      return result
    } },
    { getEvidence: async (input) => {
      assert.deepEqual(input, { requestId: 'request', sessionReference: record.sessionReference })
      return { status: 'available', evidence }
    } },
  ))
  const input = { requestId: 'request', sessionReference: record.sessionReference }
  assert.equal((await authority.validate(input)).resolution.valid, true)
  for (const invalid of [
    { ...verified, sessionReference: 'other' },
    { ...verified, principalReference: 'other' },
    { ...verified, expiresAt: 'invalid' },
    { ...verified, expiresAt: '2000-01-01T00:00:00Z' },
    { status: 'rejected' },
  ]) {
    result = invalid
    assert.equal((await authority.validate(input)).resolution.valid, false)
  }
  result = unavailable
  assert.deepEqual(await authority.validate(input), unavailable)
  assert.deepEqual(await authority.validate({ ...input, requestId: '' }), unavailable)
})
