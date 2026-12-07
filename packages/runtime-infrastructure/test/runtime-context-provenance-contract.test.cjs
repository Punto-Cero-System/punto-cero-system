const assert = require('node:assert/strict')
const { test } = require('node:test')
const { createRuntimeConsumerEntry } = require('./fixtures/runtime-persistence.cjs')

const {
  ConsumerTrustValidationError,
  createRuntimeApplication,
} = require('../../runtime-application/dist/index.js')
const { RuntimeExecutionDispatcher } = require('../../runtime-application/dist/orchestration/RuntimeExecutionDispatcher.js')
const { AdmissionService, RuntimeEvidenceAdapter, UnavailableCoreEvidenceProvider } = require('../dist/index.js')
const { evidence } = require('./fixtures/core-evidence.cjs')

const principal = { consumerId: 'verified', trustStatus: 'trusted', scopes: ['runtime.execute'], capabilities: [] }
const session = { valid: true, sessionReference: 'session', principalReference: 'identity', expiresAt: '2030-01-01T00:00:00.000Z' }
const identity = { resolved: true, consumerId: 'verified', consumerIdentityReference: 'identity', globalIdentityReference: 'global' }
const license = { licenseId: 'license', state: 'active', active: true }
const capability = { capabilityId: 'capability', enabled: true }
const workspace = {
  resolved: true, session, globalIdentityReference: 'global',
  workspace: { workspaceId: 'workspace', resolved: true },
  license, capability, authorization: { decision: 'allowed' },
}

function request() {
  return {
    requestId: 'request',
    consumerId: 'caller',
    principalReference: 'session',
    credentialReference: 'credential',
    identityReference: 'identity',
    integrationMetadata: { integrationVersion: '1' },
    initialContext: {
      licenseId: 'license',
      workspaceId: 'workspace',
      requestedCapabilityIds: ['capability'],
      metadata: { identityEvidence: 'consumer-forgery', admitted: true },
    },
    operation: {
      kind: 'consumer-context',
      request: {
        requestId: 'operation',
        timestamp: '2026-01-01T00:00:00.000Z',
        payload: { consumerId: 'caller', contextEnvelope: { admitted: true } },
      },
    },
  }
}

function createHarness(t, options = {}) {
  const calls = []
  const providerInputs = []
  let runtimeCalls = 0
  let factoryCalls = 0
  let admissionInput
  let observedEnvelope
  const internalEnvelope = {
    systemContext: { identity: { id: identity.globalIdentityReference }, organization: {}, workspace: {}, license: {} },
  }
  const resolutions = { consumerTrust: principal, session, identity, license, capability, workspace }
  const authorities = {}
  for (const [name, resolution] of Object.entries(resolutions)) {
    const method = name === 'consumerTrust' || name === 'session' ? 'validate' : 'resolve'
    authorities[name] = {
      [method]: async (input) => {
        calls.push({ name, input })
        return { status: 'resolved', resolution }
      },
    }
  }
  const provider = options.provider ?? { getEvidence: async () => ({ status: 'available', evidence }) }
  const unexpected = async () => { throw new Error('unexpected adapter call') }
  const dependencies = {
    authorities,
    evidence: {
      provider: { getEvidence: async (input) => {
        providerInputs.push(input)
        return provider.getEvidence(input)
      } },
      adapter: new RuntimeEvidenceAdapter(),
      verifier: require('./fixtures/core-evidence.cjs').testVerifier,
    },
    adapters: {
      consumerRegistry: { getConsumer: async (consumerId) => {
        runtimeCalls += 1
        return { consumerId, resolved: true }
      } },
      workspace: { resolveWorkspace: unexpected, getWorkspaceContext: unexpected },
      provisioning: { resolveWorkspace: unexpected },
      capability: { resolveCapability: unexpected },
      authorization: { evaluate: unexpected },
      context: { getContextEnvelope: (envelope) => {
        observedEnvelope = envelope
        return envelope
      } },
      license: { getLicense: unexpected },
    },
  }
  const admission = new AdmissionService(() => {
    factoryCalls += 1
    return internalEnvelope
  })
  const admit = admission.admitContext.bind(admission)
  t.mock.method(admission, 'admitContext', async (input) => {
    admissionInput = input
    const result = await admit(input)
    if (options.afterAdmission) options.afterAdmission(input, result)
    return result
  })
  const entry = createRuntimeConsumerEntry(dependencies, admission, { validate: async () => principal })
  const application = createRuntimeApplication(dependencies)
  entry.initialize()
  application.initialize()
  t.after(() => { entry.shutdown(); application.shutdown() })
  return {
    entry, application, calls, providerInputs, internalEnvelope,
    runtimeCalls: () => runtimeCalls,
    factoryCalls: () => factoryCalls,
    admissionInput: () => admissionInput,
    observedEnvelope: () => observedEnvelope,
  }
}

function unavailable(error) {
  return error instanceof ConsumerTrustValidationError && error.code === 'unavailable'
}

test('consumer context and claimed admission cannot execute without provider evidence', async (t) => {
  const h = createHarness(t, { provider: new UnavailableCoreEvidenceProvider() })
  const input = request()
  await assert.rejects(h.entry.execute(input), unavailable)
  assert.throws(() => h.application.execute(input.operation), unavailable)
  assert.deepEqual(h.providerInputs, [{ requestId: 'request' }])
  assert.deepEqual(h.calls, [])
  assert.equal(h.factoryCalls(), 0)
  assert.equal(h.runtimeCalls(), 0)
})

test('simulated evidence reaches Authorities from the configured provider, not consumer metadata', async (t) => {
  const h = createHarness(t)
  const result = await h.entry.execute(request())
  const identityCall = h.calls.find(({ name }) => name === 'identity')
  assert.deepEqual(h.providerInputs, [{ requestId: 'request' }])
  assert.equal(identityCall.input.consumerIdentityReference, 'identity')
  assert.strictEqual(identityCall.input.evidence, evidence.identityEvidence)
  assert.equal(result.response.success, true)
  assert.equal(h.runtimeCalls(), 1)
})

test('Admission returns unavailable for incomplete resolutions without creating an envelope', async () => {
  let factoryCalls = 0
  const admission = new AdmissionService(() => {
    factoryCalls += 1
    return { systemContext: { identity: {}, organization: {}, workspace: {}, license: {} } }
  })
  const result = await admission.admitContext({
    consumerId: principal.consumerId,
    verifiedPrincipal: principal,
    authorityExecutionContext: {
      consumerPrincipal: principal,
      sessionValidation: session,
      globalIdentityResolution: identity,
      licenseResolution: license,
      capabilityResolutions: [capability],
    },
  })
  assert.equal(result.status, 'unavailable')
  assert.equal(factoryCalls, 0)
})

test('Runtime requires an admitted operation even when a caller supplies a shaped envelope', async (t) => {
  const h = createHarness(t)
  const input = request()
  const dispatcher = new RuntimeExecutionDispatcher(h.application, {
    run: (_context, callback) => callback(),
    getCurrent: () => undefined,
  })
  assert.throws(() => dispatcher.dispatch({
    operation: input.operation,
    requestId: 'direct',
    contextEnvelope: h.internalEnvelope,
  }), unavailable)
  assert.equal(h.runtimeCalls(), 0)

  const result = await h.entry.execute(input)
  assert.equal(result.response.success, true)
  assert.strictEqual(h.observedEnvelope(), h.internalEnvelope)
  assert.equal(h.factoryCalls(), 1)
  assert.equal(h.runtimeCalls(), 1)
})

test('replacing original consumer references after Admission does not replace simulated resolutions', async (t) => {
  const input = request()
  let resolvedBefore
  let resolvedAfter
  const h = createHarness(t, {
    afterAdmission: (admissionInput, result) => {
      assert.equal(result.status, 'admitted')
      const { authorityExecutionContext } = admissionInput
      const snapshot = () => structuredClone({
        identity: authorityExecutionContext.globalIdentityResolution,
        capabilities: authorityExecutionContext.capabilityResolutions,
        workspace: authorityExecutionContext.workspaceLaunchResolution,
      })
      resolvedBefore = snapshot()
      input.identityReference = 'changed-after-admission'
      input.initialContext.workspaceId = 'changed-after-admission'
      input.initialContext.requestedCapabilityIds = ['changed-after-admission']
      resolvedAfter = snapshot()
    },
  })
  const result = await h.entry.execute(input)
  assert.equal(h.calls.find(({ name }) => name === 'identity').input.consumerIdentityReference, 'identity')
  assert.equal(h.calls.find(({ name }) => name === 'workspace').input.workspaceId, 'workspace')
  assert.equal(h.calls.find(({ name }) => name === 'capability').input.capabilityId, 'capability')
  assert.deepEqual(resolvedBefore, { identity, capabilities: [capability], workspace })
  assert.deepEqual(resolvedAfter, resolvedBefore)
  assert.strictEqual(h.admissionInput().authorityExecutionContext.globalIdentityResolution, identity)
  assert.strictEqual(h.observedEnvelope(), h.internalEnvelope)
  assert.equal(result.response.data.context.systemContext.identity.id, 'global')
  assert.equal(h.runtimeCalls(), 1)
})
