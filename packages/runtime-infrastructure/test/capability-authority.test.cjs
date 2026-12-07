const assert = require('node:assert/strict')
const { test } = require('node:test')
const { createRuntimeConsumerEntry } = require('./fixtures/runtime-persistence.cjs')
const { evidenceDependencies } = require('./fixtures/core-evidence.cjs')

const { MemoryCapabilityRepository } = require('../dist/adapters/capability/MemoryCapabilityRepository.js')
const { CapabilityService } = require('../dist/adapters/capability/CapabilityService.js')
const { CapabilityAuthority } = require('../dist/adapters/capability/CapabilityAuthority.js')
const { createAuthorities } = require('../dist/index.js')
const {
  AuthorityOrchestrator,
  ConsumerTrustValidationError,
} = require('../../runtime-application/dist/index.js')

const unavailable = { status: 'unavailable', reason: 'authority-unavailable' }
const capability = { capabilityId: 'test-capability', enabled: true }
const principal = {
  consumerId: 'test-consumer',
  trustStatus: 'trusted',
  scopes: ['runtime.execute'],
  capabilities: [],
}
const request = {
  requestId: 'test-request',
  consumerId: principal.consumerId,
  principalReference: 'test-session',
  credentialReference: 'test-credential',
  identityReference: 'test-identity',
  integrationMetadata: { integrationVersion: 'test' },
  initialContext: {
    licenseId: 'test-license',
    workspaceId: 'test-workspace',
    requestedCapabilityIds: [capability.capabilityId, 'second-capability'],
  },
  operation: {
    kind: 'consumer-context',
    request: {
      requestId: 'test-request',
      consumerId: principal.consumerId,
      timestamp: '2026-01-01T00:00:00.000Z',
      payload: { consumerId: principal.consumerId },
    },
  },
}

test('capability references and enabled stored records do not authorize execution', async () => {
  const service = new CapabilityService(new MemoryCapabilityRepository([capability]))
  const authority = new CapabilityAuthority(service)
  assert.deepEqual(await service.findById(capability.capabilityId), capability)
  for (const capabilityId of [capability.capabilityId, 'missing', '']) {
    assert.deepEqual(await authority.resolve({ requestId: 'test', capabilityId }), unavailable)
  }
  assert.deepEqual(await createAuthorities().capability.resolve({
    requestId: 'test',
    capabilityId: capability.capabilityId,
  }), unavailable)
})

test('capability resolution does not query the repository without validated evidence', async () => {
  let lookups = 0
  const authority = new CapabilityAuthority(new CapabilityService({
    findById: async () => { lookups += 1; throw new Error('unexpected lookup') },
  }))
  assert.deepEqual(await authority.resolve({ requestId: 'test', capabilityId: capability.capabilityId }), unavailable)
  assert.equal(lookups, 0)
})

test('memory capability lookup rejects ambiguous records and protects stored data', async () => {
  const source = { ...capability }
  const repository = new MemoryCapabilityRepository([source])
  source.enabled = false
  assert.equal(await repository.findById('missing'), null)
  assert.deepEqual(await repository.findById(capability.capabilityId), capability)
  const returned = await repository.findById(capability.capabilityId)
  returned.enabled = false
  assert.deepEqual(await repository.findById(capability.capabilityId), capability)
  assert.equal(await new MemoryCapabilityRepository([capability, capability]).findById(capability.capabilityId), null)
})

test('capability stops orchestration and admission after simulated preceding authorities', async () => {
  let lookups = 0
  let workspaceCalls = 0
  const authorities = createAuthorities()
  authorities.consumerTrust = { validate: async () => ({ status: 'resolved', resolution: principal }) }
  authorities.session = { validate: async () => ({
    status: 'resolved',
    resolution: {
      valid: true,
      sessionReference: request.principalReference,
      principalReference: request.identityReference,
      expiresAt: '2030-01-01T00:00:00.000Z',
    },
  }) }
  authorities.identity = { resolve: async () => ({
    status: 'resolved',
    resolution: {
      resolved: true,
      consumerId: principal.consumerId,
      consumerIdentityReference: request.identityReference,
      globalIdentityReference: 'test-global-identity',
    },
  }) }
  authorities.license = { resolve: async () => ({
    status: 'resolved',
    resolution: { licenseId: 'test-license', state: 'active', active: true },
  }) }
  authorities.capability = new CapabilityAuthority(new CapabilityService({
    findById: async () => { lookups += 1; throw new Error('unexpected lookup') },
  }))
  authorities.workspace = { resolve: async () => { workspaceCalls += 1; return unavailable } }
  const validator = { validate: async () => principal }
  const orchestration = await new AuthorityOrchestrator(authorities, validator, evidenceDependencies).execute(request)
  assert.equal(orchestration.status, 'unavailable')
  assert.equal(orchestration.authority, 'capability')
  assert.equal(orchestration.reason, 'authority-unavailable')
  assert.equal(orchestration.context.capabilityResolutions, undefined)
  assert.equal(lookups, 0)
  assert.equal(workspaceCalls, 0)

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
  assert.equal(workspaceCalls, 0)
})
