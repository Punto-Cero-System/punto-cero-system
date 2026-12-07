const assert = require('node:assert/strict')
const { test } = require('node:test')
const { createRuntimeConsumerEntry } = require('./fixtures/runtime-persistence.cjs')
const { evidenceDependencies } = require('./fixtures/core-evidence.cjs')

const { MemoryIdentityRepository } = require('../dist/adapters/identity/MemoryIdentityRepository.js')
const { IdentityService } = require('../dist/adapters/identity/IdentityService.js')
const { IdentityAuthority } = require('../dist/adapters/identity/IdentityAuthority.js')
const { createAuthorities } = require('../dist/index.js')
const {
  AuthorityOrchestrator,
  ConsumerTrustValidationError,
} = require('../../runtime-application/dist/index.js')

const unavailable = { status: 'unavailable', reason: 'authority-unavailable' }
const identity = {
  consumerId: 'test-consumer',
  consumerIdentityReference: 'test-reference',
  globalIdentityReference: 'test-global-reference',
}
const principal = {
  consumerId: identity.consumerId,
  trustStatus: 'trusted',
  scopes: ['runtime.execute'],
  capabilities: [],
}
const request = {
  requestId: 'test-request',
  consumerId: identity.consumerId,
  principalReference: 'test-session',
  credentialReference: 'test-credential',
  identityReference: identity.consumerIdentityReference,
  integrationMetadata: { integrationVersion: 'test' },
  initialContext: {},
  operation: {
    kind: 'consumer-context',
    request: {
      requestId: 'test-request',
      consumerId: identity.consumerId,
      timestamp: '2026-01-01T00:00:00.000Z',
      payload: { consumerId: identity.consumerId },
    },
  },
}

test('stored identity references do not establish an authenticated identity', async () => {
  const repository = new MemoryIdentityRepository([identity])
  const service = new IdentityService(repository)
  const authority = new IdentityAuthority(service)
  assert.deepEqual(await service.findByReference(identity.consumerId, identity.consumerIdentityReference), identity)
  for (const [consumerId, consumerIdentityReference] of [
    [identity.consumerId, identity.consumerIdentityReference],
    [identity.consumerId, 'missing'],
    ['other-consumer', identity.consumerIdentityReference],
  ]) {
    assert.deepEqual(await authority.resolve({ requestId: 'test', consumerId, consumerIdentityReference }), unavailable)
  }
  assert.deepEqual(await createAuthorities().identity.resolve({
    requestId: 'test',
    consumerId: identity.consumerId,
    consumerIdentityReference: identity.consumerIdentityReference,
  }), unavailable)
})

test('identity resolution does not query repository without authenticated evidence', async () => {
  let lookups = 0
  const authority = new IdentityAuthority(new IdentityService({
    findByReference: async () => { lookups += 1; throw new Error('unexpected lookup') },
  }))
  assert.deepEqual(await authority.resolve({
    requestId: 'test',
    consumerId: identity.consumerId,
    consumerIdentityReference: identity.consumerIdentityReference,
  }), unavailable)
  assert.equal(lookups, 0)
})

test('memory identity lookup is scoped and rejects ambiguous records', async () => {
  const source = { ...identity }
  const repository = new MemoryIdentityRepository([source])
  source.globalIdentityReference = 'changed'
  assert.equal(await repository.findByReference('other-consumer', identity.consumerIdentityReference), null)
  assert.deepEqual(await repository.findByReference(identity.consumerId, identity.consumerIdentityReference), identity)
  const returned = await repository.findByReference(identity.consumerId, identity.consumerIdentityReference)
  returned.globalIdentityReference = 'changed'
  assert.deepEqual(await repository.findByReference(identity.consumerId, identity.consumerIdentityReference), identity)
  const duplicates = new MemoryIdentityRepository([identity, identity])
  assert.equal(await duplicates.findByReference(identity.consumerId, identity.consumerIdentityReference), null)
})

test('identity stops orchestration and admission even after a simulated session', async () => {
  let lookups = 0
  const authorities = createAuthorities()
  authorities.consumerTrust = { validate: async () => ({ status: 'resolved', resolution: principal }) }
  authorities.session = { validate: async () => ({
    status: 'resolved',
    resolution: {
      valid: true,
      sessionReference: request.principalReference,
      principalReference: identity.consumerIdentityReference,
      expiresAt: '2030-01-01T00:00:00.000Z',
    },
  }) }
  authorities.identity = new IdentityAuthority(new IdentityService({
    findByReference: async () => { lookups += 1; throw new Error('unexpected lookup') },
  }))
  let licenseCalls = 0
  authorities.license = { resolve: async () => { licenseCalls += 1; return unavailable } }
  const validator = { validate: async () => principal }
  const orchestration = await new AuthorityOrchestrator(authorities, validator, evidenceDependencies).execute(request)
  assert.equal(orchestration.status, 'unavailable')
  assert.equal(orchestration.authority, 'identity')
  assert.equal(orchestration.reason, 'authority-unavailable')
  assert.equal(orchestration.context.sessionValidation.valid, true)
  assert.equal(orchestration.context.globalIdentityResolution, undefined)
  assert.equal(lookups, 0)
  assert.equal(licenseCalls, 0)

  let admissions = 0
  const entry = createRuntimeConsumerEntry({
    authorities,
    evidence: evidenceDependencies,
    adapters: {
      consumerRegistry: { getConsumer: async () => { throw new Error('unexpected lookup') } },
      workspace: {
        resolveWorkspace: async () => { throw new Error('unexpected lookup') },
        getWorkspaceContext: async () => { throw new Error('unexpected lookup') },
      },
      provisioning: { resolveWorkspace: async () => { throw new Error('unexpected lookup') } },
      capability: { resolveCapability: async () => { throw new Error('unexpected lookup') } },
      authorization: { evaluate: async () => { throw new Error('unexpected authorization') } },
      context: { getContextEnvelope: () => { throw new Error('unexpected context') } },
      license: { getLicense: async () => { throw new Error('unexpected lookup') } },
    },
  }, {
    admitContext: async () => { admissions += 1; throw new Error('unexpected admission') },
  }, validator)
  entry.initialize()
  await assert.rejects(entry.execute(request), (error) =>
    error instanceof ConsumerTrustValidationError && error.code === 'unavailable'
  )
  assert.equal(admissions, 0)
  assert.equal(lookups, 0)
  assert.equal(licenseCalls, 0)
})
