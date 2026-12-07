const assert = require('node:assert/strict')
const { test } = require('node:test')
const { createRuntimeConsumerEntry } = require('./fixtures/runtime-persistence.cjs')
const { evidenceDependencies } = require('./fixtures/core-evidence.cjs')

const { MemoryWorkspaceRepository } = require('../dist/adapters/workspace/MemoryWorkspaceRepository.js')
const { WorkspaceService } = require('../dist/adapters/workspace/WorkspaceService.js')
const { WorkspaceAuthority } = require('../dist/adapters/workspace/WorkspaceAuthority.js')
const { createAuthorities } = require('../dist/index.js')
const {
  AuthorityOrchestrator,
  ConsumerTrustValidationError,
} = require('../../runtime-application/dist/index.js')

const unavailable = { status: 'unavailable', reason: 'authority-unavailable' }
const workspace = { workspaceId: 'test-workspace', enabled: true }
const workspaceRequest = {
  requestId: 'test-request',
  sessionReference: 'test-session',
  globalIdentityReference: 'test-global-identity',
  workspaceId: workspace.workspaceId,
}
const principal = {
  consumerId: 'test-consumer',
  trustStatus: 'trusted',
  scopes: ['runtime.execute'],
  capabilities: [],
}
const request = {
  requestId: workspaceRequest.requestId,
  consumerId: principal.consumerId,
  principalReference: workspaceRequest.sessionReference,
  credentialReference: 'test-credential',
  identityReference: 'test-identity',
  integrationMetadata: { integrationVersion: 'test' },
  initialContext: {
    licenseId: 'test-license',
    workspaceId: workspace.workspaceId,
    requestedCapabilityIds: ['test-capability'],
  },
  operation: {
    kind: 'consumer-context',
    request: {
      requestId: workspaceRequest.requestId,
      consumerId: principal.consumerId,
      timestamp: '2026-01-01T00:00:00.000Z',
      payload: { consumerId: principal.consumerId },
    },
  },
}

test('workspace references and enabled stored records do not validate a workspace', async () => {
  const service = new WorkspaceService(new MemoryWorkspaceRepository([workspace]))
  const authority = new WorkspaceAuthority(service)
  assert.deepEqual(await service.findById(workspace.workspaceId), workspace)
  for (const workspaceId of [workspace.workspaceId, 'missing', '']) {
    assert.deepEqual(await authority.resolve({ ...workspaceRequest, workspaceId }), unavailable)
  }
  assert.deepEqual(await createAuthorities().workspace.resolve(workspaceRequest), unavailable)
})

test('workspace resolution does not query the repository without validated evidence', async () => {
  let lookups = 0
  const authority = new WorkspaceAuthority(new WorkspaceService({
    findById: async () => { lookups += 1; throw new Error('unexpected lookup') },
  }))
  assert.deepEqual(await authority.resolve(workspaceRequest), unavailable)
  assert.equal(lookups, 0)
})

test('memory workspace lookup rejects ambiguous records and protects stored data', async () => {
  const source = { ...workspace }
  const repository = new MemoryWorkspaceRepository([source])
  source.enabled = false
  assert.equal(await repository.findById('missing'), null)
  assert.deepEqual(await repository.findById(workspace.workspaceId), workspace)
  const returned = await repository.findById(workspace.workspaceId)
  returned.enabled = false
  assert.deepEqual(await repository.findById(workspace.workspaceId), workspace)
  assert.equal(await new MemoryWorkspaceRepository([workspace, workspace]).findById(workspace.workspaceId), null)
})

test('workspace stops orchestration and admission after simulated preceding authorities', async () => {
  let lookups = 0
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
      globalIdentityReference: workspaceRequest.globalIdentityReference,
    },
  }) }
  authorities.license = { resolve: async () => ({
    status: 'resolved',
    resolution: { licenseId: 'test-license', state: 'active', active: true },
  }) }
  authorities.capability = { resolve: async ({ capabilityId }) => ({
    status: 'resolved',
    resolution: { capabilityId, enabled: true },
  }) }
  authorities.workspace = new WorkspaceAuthority(new WorkspaceService({
    findById: async () => { lookups += 1; throw new Error('unexpected lookup') },
  }))
  const validator = { validate: async () => principal }
  const orchestration = await new AuthorityOrchestrator(authorities, validator, evidenceDependencies).execute(request)
  assert.equal(orchestration.status, 'unavailable')
  assert.equal(orchestration.authority, 'workspace')
  assert.equal(orchestration.reason, 'authority-unavailable')
  assert.equal(orchestration.context.workspaceResolution, undefined)
  assert.equal(orchestration.context.workspaceLaunchResolution, undefined)
  assert.equal(lookups, 0)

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
})
