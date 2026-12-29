const assert = require('node:assert/strict')
const { test } = require('node:test')
const { createRuntimeConsumerEntry } = require('./fixtures/runtime-persistence.cjs')
const { evidenceDependencies } = require('./fixtures/core-evidence.cjs')

const { AdmissionPolicy } = require('../dist/adapters/admission/AdmissionPolicy.js')
const { RuntimeContextAssemblyService } = require('../dist/adapters/admission/RuntimeContextAssemblyService.js')
const { AdmissionService, createAuthorities } = require('../dist/index.js')
const {
  ConsumerTrustValidationError,
} = require('../../runtime-application/dist/index.js')

const principal = {
  consumerId: 'consumer',
  trustStatus: 'trusted',
  scopes: ['runtime.execute'],
  capabilities: [],
}
const session = {
  valid: true,
  sessionReference: 'session',
  principalReference: 'identity',
  expiresAt: '2030-01-01T00:00:00.000Z',
}
const identity = {
  resolved: true,
  consumerId: principal.consumerId,
  consumerIdentityReference: 'identity',
  globalIdentityReference: 'global-identity',
}
const license = { licenseId: 'license', state: 'active', active: true }
const capability = { capabilityId: 'capability', enabled: true }
const workspaceLaunch = {
  resolved: true,
  session,
  globalIdentityReference: identity.globalIdentityReference,
  workspace: { workspaceId: 'workspace', resolved: true },
  license,
  capability,
  authorization: { decision: 'allowed' },
}
const context = {
  consumerPrincipal: principal,
  sessionValidation: session,
  globalIdentityResolution: identity,
  licenseResolution: license,
  capabilityResolutions: [capability],
  workspaceLaunchResolution: workspaceLaunch,
}
const admissionRequest = {
  consumerId: principal.consumerId,
  verifiedPrincipal: principal,
  authorityExecutionContext: context,
}

test('context assembly projects only authority evidence without deciding its validity', () => {
  const assembler = new RuntimeContextAssemblyService()
  const input = {
    ...context,
    consumerReference: 'caller-supplied',
    workspaceReference: 'caller-workspace',
    credentialReference: 'caller-credential',
    runtimeRequest: { payload: 'caller-data' },
  }
  const assembled = assembler.assemble(input)
  assert.deepEqual(assembled, context)
  assert.notStrictEqual(assembled.capabilityResolutions, context.capabilityResolutions)
  assert.strictEqual(assembled.consumerPrincipal, principal)
  assert.strictEqual(assembled.workspaceLaunchResolution, workspaceLaunch)

  const partial = assembler.assemble({
    consumerPrincipal: principal,
    licenseResolution: { ...license, active: false },
  })
  assert.equal(partial.consumerPrincipal, principal)
  assert.equal(partial.sessionValidation, undefined)
  assert.equal(partial.licenseResolution.active, false)
  assert.equal(partial.capabilityResolutions, undefined)
  assert.equal(assembler.assemble().workspaceLaunchResolution, undefined)
})

test('admission policy receives the assembled evidence, not caller references', async () => {
  let received
  const service = new AdmissionService(
    () => { throw new Error('incomplete context must not be admitted') },
    {
      evaluate: (request) => {
        received = request
        return { status: 'unavailable', reason: 'incomplete' }
      },
    },
  )
  const result = await service.admitContext({
    ...admissionRequest,
    authorityExecutionContext: {
      consumerPrincipal: principal,
      workspaceReference: 'untrusted-reference',
    },
  })
  assert.equal(result.status, 'unavailable')
  assert.equal(received.authorityExecutionContext.consumerPrincipal, principal)
  assert.equal(received.authorityExecutionContext.workspaceLaunchResolution, undefined)
  assert.equal('workspaceReference' in received.authorityExecutionContext, false)
})

test('admission requires every authority result and denies negative outcomes', async () => {
  const policy = new AdmissionPolicy()
  assert.deepEqual(policy.evaluate(admissionRequest), { status: 'admitted' })
  for (const field of Object.keys(context)) {
    const partial = { ...context, [field]: undefined }
    assert.equal(policy.evaluate({ ...admissionRequest, authorityExecutionContext: partial }).status, 'unavailable', field)
  }
  assert.equal(policy.evaluate({ ...admissionRequest, authorityExecutionContext: undefined }).status, 'unavailable')
  assert.equal(policy.evaluate({
    ...admissionRequest,
    authorityExecutionContext: { ...context, capabilityResolutions: [] },
  }).status, 'unavailable')

  const denied = [
    { consumerPrincipal: { ...principal, trustStatus: 'untrusted' } },
    { sessionValidation: { valid: false, sessionReference: 'session', reason: 'expired' } },
    { globalIdentityResolution: { resolved: false, consumerId: 'consumer', consumerIdentityReference: 'identity', reason: 'not-found' } },
    { licenseResolution: { ...license, active: false } },
    { capabilityResolutions: [{ ...capability, enabled: false }] },
    { workspaceLaunchResolution: { resolved: false, reason: 'authorization-denied' } },
  ]
  for (const outcome of denied) {
    assert.equal(policy.evaluate({
      ...admissionRequest,
      authorityExecutionContext: { ...context, ...outcome },
    }).status, 'rejected')
  }
  assert.equal(policy.evaluate({ ...admissionRequest, consumerId: 'other' }).status, 'rejected')
  assert.equal(policy.evaluate({ ...admissionRequest, verifiedPrincipal: undefined }).status, 'rejected')
})

test('admission service never creates a context for incomplete or rejected results', async () => {
  let created = 0
  const service = new AdmissionService(() => {
    created += 1
    return { systemContext: { identity: {}, organization: {}, workspace: {}, license: {} } }
  })
  assert.equal((await service.admitContext({ consumerId: 'consumer' })).status, 'unavailable')
  assert.equal((await service.admitContext({ ...admissionRequest, consumerId: 'other' })).status, 'rejected')
  assert.equal(created, 0)
  const result = await service.admitContext(admissionRequest)
  assert.equal(result.status, 'admitted')
  assert.equal(created, 1)
  assert.deepEqual(result.resolutions, [])
})

test('authority failure stops before admission and runtime; a complete pipeline reaches both', async () => {
  const request = {
    requestId: 'request',
    consumerId: principal.consumerId,
    principalReference: session.sessionReference,
    credentialReference: 'credential',
    identityReference: identity.consumerIdentityReference,
    integrationMetadata: { integrationVersion: 'test' },
    initialContext: {
      licenseId: license.licenseId,
      workspaceId: workspaceLaunch.workspace.workspaceId,
      requestedCapabilityIds: [capability.capabilityId],
    },
    operation: {
      kind: 'core-execution',
      request: {
        requestId: 'operation',
        consumerId: principal.consumerId,
        timestamp: '2026-01-01T00:00:00.000Z',
        payload: {
          solicitud: { cuerpo: {}, referencia: 'request' },
          referencia_consumidor: principal.consumerId,
          referencia_identidad: null,
          accion: 'test',
          capacidad: capability.capabilityId,
          destinatario: null,
        },
      },
    },
  }
  const stages = ['consumerTrust', 'session', 'identity', 'license', 'capability', 'workspace']
  const values = [principal, session, identity, license, capability, workspaceLaunch]
  const deniedValues = [
    { ...principal, trustStatus: 'untrusted' },
    { valid: false, sessionReference: 'session', reason: 'expired' },
    { resolved: false, consumerId: 'consumer', consumerIdentityReference: 'identity', reason: 'not-found' },
    { ...license, active: false },
    { ...capability, enabled: false },
    { resolved: false, reason: 'authorization-denied' },
  ]
  const cases = [
    ...stages.flatMap((stage) => [
      { stage, outcome: 'unavailable' },
      { stage, outcome: 'rejected' },
    ]),
    { stage: undefined, outcome: 'admitted' },
  ]
  for (const { stage: failingStage, outcome } of cases) {
    let contexts = 0
    let executions = 0
    const authorities = createAuthorities()
    stages.forEach((stage, index) => {
      const method = index < 2 ? 'validate' : 'resolve'
      authorities[stage] = {
        [method]: async () => stage === failingStage && outcome === 'unavailable'
          ? { status: 'unavailable', reason: 'authority-unavailable' }
          : { status: 'resolved', resolution: stage === failingStage ? deniedValues[index] : values[index] },
      }
    })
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
        coreExecution: { execute: async () => { executions += 1; return { result: 'executed' } } },
      },
    }, new AdmissionService(() => {
      contexts += 1
      return { systemContext: { identity: {}, organization: {}, workspace: {}, license: {} } }
    }), { validate: async () => principal })
    entry.initialize()
    if (failingStage === undefined) {
      const result = await entry.execute(request)
      assert.equal(result.response.kind, 'core-execution')
      assert.equal(contexts, 1)
      assert.equal(executions, 1)
    } else {
      await assert.rejects(entry.execute(request), (error) =>
        error instanceof ConsumerTrustValidationError && error.code === outcome
      )
      assert.equal(contexts, 0, failingStage)
      assert.equal(executions, 0, failingStage)
    }
  }
})

test('admission denies mismatched session, entitlement, capability and workspace evidence', () => {
  const policy = new AdmissionPolicy()
  const conflicts = [
    { session: { ...session, sessionReference: 'another-session' } },
    { globalIdentityReference: 'another-principal' },
    { license: { ...license, licenseId: 'another-license' } },
    { capability: { ...capability, capabilityId: 'out-of-scope' } },
    { authorization: { decision: 'denied', reason: 'tenant-mismatch' } },
    { workspace: { resolved: false } },
  ]
  for (const conflict of conflicts) {
    const authorityExecutionContext = { ...context, workspaceLaunchResolution: { ...workspaceLaunch, ...conflict } }
    assert.equal(policy.evaluate({ ...admissionRequest, authorityExecutionContext }).status, 'rejected')
  }
  const expired = { ...context, licenseResolution: { ...license, active: false, state: 'expired' } }
  assert.equal(policy.evaluate({ ...admissionRequest, authorityExecutionContext: expired }).status, 'rejected')
})
