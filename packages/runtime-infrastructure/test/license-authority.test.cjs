const assert = require('node:assert/strict')
const { test } = require('node:test')
const { createRuntimeConsumerEntry } = require('./fixtures/runtime-persistence.cjs')
const { evidenceDependencies } = require('./fixtures/core-evidence.cjs')

const { MemoryLicenseRepository } = require('../dist/adapters/license/MemoryLicenseRepository.js')
const { LicenseService } = require('../dist/adapters/license/LicenseService.js')
const { LicenseAuthority } = require('../dist/adapters/license/LicenseAuthority.js')
const { createAuthorities } = require('../dist/index.js')
const {
  AuthorityOrchestrator,
  ConsumerTrustValidationError,
} = require('../../runtime-application/dist/index.js')

const unavailable = { status: 'unavailable', reason: 'authority-unavailable' }
const license = { licenseId: 'test-license', state: 'active', active: true }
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
  initialContext: { licenseId: license.licenseId, workspaceId: 'test-workspace' },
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

test('a license reference or an active stored license does not constitute validated evidence', async () => {
  const service = new LicenseService(new MemoryLicenseRepository([license]))
  const authority = new LicenseAuthority(service)
  assert.deepEqual(await service.findById(license.licenseId), license)
  for (const licenseId of [license.licenseId, 'missing', '']) {
    assert.deepEqual(await authority.resolve({ requestId: 'test', licenseId }), unavailable)
  }
  assert.deepEqual(await createAuthorities().license.resolve({
    requestId: 'test',
    licenseId: license.licenseId,
  }), unavailable)
})

test('license resolution does not query repository without validated evidence', async () => {
  let lookups = 0
  const authority = new LicenseAuthority(new LicenseService({
    findById: async () => { lookups += 1; throw new Error('unexpected lookup') },
  }))
  assert.deepEqual(await authority.resolve({ requestId: 'test', licenseId: license.licenseId }), unavailable)
  assert.equal(lookups, 0)
})

test('memory license lookup rejects ambiguous records and protects stored data', async () => {
  const source = { ...license }
  const repository = new MemoryLicenseRepository([source])
  source.state = 'changed'
  assert.equal(await repository.findById('missing'), null)
  assert.deepEqual(await repository.findById(license.licenseId), license)
  const returned = await repository.findById(license.licenseId)
  returned.state = 'changed'
  assert.deepEqual(await repository.findById(license.licenseId), license)
  assert.equal(await new MemoryLicenseRepository([license, license]).findById(license.licenseId), null)
})

test('license stops orchestration and admission after simulated preceding authorities', async () => {
  let lookups = 0
  let capabilityCalls = 0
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
  authorities.license = new LicenseAuthority(new LicenseService({
    findById: async () => { lookups += 1; throw new Error('unexpected lookup') },
  }))
  authorities.capability = { resolve: async () => { capabilityCalls += 1; return unavailable } }
  const validator = { validate: async () => principal }
  const orchestration = await new AuthorityOrchestrator(authorities, validator, evidenceDependencies).execute(request)
  assert.equal(orchestration.status, 'unavailable')
  assert.equal(orchestration.authority, 'license')
  assert.equal(orchestration.reason, 'authority-unavailable')
  assert.equal(orchestration.context.licenseResolution, undefined)
  assert.equal(lookups, 0)
  assert.equal(capabilityCalls, 0)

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
  assert.equal(capabilityCalls, 0)
})
