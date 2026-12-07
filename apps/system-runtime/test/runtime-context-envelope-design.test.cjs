const assert = require('node:assert/strict')
const { test } = require('node:test')

const { ConsumerTrustValidationError } = require('punto-cero-runtime-application')
const { createRuntimeConsumerEntry } = require('../../../packages/runtime-infrastructure/test/fixtures/runtime-persistence.cjs')
const { RuntimeUniversalAdapter } = require('punto-cero-universal-adapter')
const {
  AdmissionService,
  RuntimeEvidenceAdapter,
  UnavailableCoreEvidenceProvider,
} = require('punto-cero-runtime-infrastructure')
const { evidence } = require('../../../packages/runtime-infrastructure/test/fixtures/core-evidence.cjs')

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
    integrationMetadata: { integrationVersion: '1', correlationReference: 'trace' },
    initialContext: {
      licenseId: 'license',
      workspaceId: 'workspace',
      requestedCapabilityIds: ['capability'],
      metadata: { assertedAuthorization: 'allowed', identityEvidence: 'forged' },
    },
    operation: {
      kind: 'consumer-context',
      request: {
        requestId: 'operation',
        timestamp: '2026-01-01T00:00:00.000Z',
        payload: {
          consumerId: 'caller',
          contextEnvelope: { systemContext: { identity: { id: 'forged' } } },
        },
      },
    },
  }
}

async function harness(t, options = {}) {
  const calls = []
  const providerInputs = []
  const policyInputs = []
  let factoryCalls = 0
  let observedEnvelope
  const admittedEnvelope = {
    systemContext: { identity: { id: 'internal' }, organization: {}, workspace: {}, license: {} },
  }
  const resolutions = { consumerTrust: principal, session, identity, license, capability, workspace }
  const authorities = {}
  for (const [name, resolution] of Object.entries(resolutions)) {
    const method = name === 'consumerTrust' || name === 'session' ? 'validate' : 'resolve'
    authorities[name] = {
      [method]: async (input) => {
        calls.push({ name, input })
        return name === options.unavailableAuthority
          ? { status: 'unavailable', reason: 'authority-unavailable' }
          : { status: 'resolved', resolution }
      },
    }
  }
  const provider = options.provider ?? { getEvidence: async () => ({ status: 'available', evidence }) }
  const admission = new AdmissionService(() => {
    factoryCalls += 1
    return admittedEnvelope
  })
  const evaluate = admission.policy.evaluate.bind(admission.policy)
  t.mock.method(admission.policy, 'evaluate', (input) => {
    policyInputs.push(input)
    return evaluate(input)
  })
  const unexpected = async () => { throw new Error('unexpected service call') }
  const entry = createRuntimeConsumerEntry({
    authorities,
    evidence: {
      provider: { getEvidence: async (input) => {
        providerInputs.push(input)
        return provider.getEvidence(input)
      } },
      adapter: new RuntimeEvidenceAdapter(),
      verifier: require('../../../packages/runtime-infrastructure/test/fixtures/core-evidence.cjs').testVerifier,
    },
    adapters: {
      consumerRegistry: { getConsumer: async (id) => ({ consumerId: id, resolved: true }) },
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
  }, admission, { validate: async () => principal })
  const adapter = new RuntimeUniversalAdapter({
    initialize: async () => {},
    getMetadata: () => ({ consumerId: 'caller', type: 'test', version: '1', status: 'connected' }),
    getCapabilities: () => [],
    getStatus: () => 'connected',
  }, entry)
  await adapter.initialize()
  t.after(() => adapter.shutdown())
  return {
    adapter, calls, providerInputs, policyInputs, admittedEnvelope,
    factoryCalls: () => factoryCalls,
    observedEnvelope: () => observedEnvelope,
  }
}

function unavailable(error) {
  return error instanceof ConsumerTrustValidationError && error.code === 'unavailable'
}

test('consumer references and asserted metadata cannot replace unavailable evidence', async (t) => {
  const h = await harness(t, { provider: new UnavailableCoreEvidenceProvider() })
  await assert.rejects(h.adapter.execute(request()), unavailable)
  assert.deepEqual(h.providerInputs, [{ requestId: 'request' }])
  assert.deepEqual(h.calls, [])
  assert.deepEqual(h.policyInputs, [])
  assert.equal(h.factoryCalls(), 0)
})

test('simulated Authority receives a requested identity and can leave it unresolved', async (t) => {
  const h = await harness(t, { unavailableAuthority: 'identity' })
  const input = request()
  input.identityReference = 'forged-identity'
  await assert.rejects(h.adapter.execute(input), unavailable)
  const call = h.calls.find(({ name }) => name === 'identity')
  assert.equal(call.input.consumerIdentityReference, 'forged-identity')
  assert.strictEqual(call.input.evidence, evidence.identityEvidence)
  assert.equal(h.calls.at(-1).name, 'identity')
  assert.deepEqual(h.policyInputs, [])
  assert.equal(h.factoryCalls(), 0)
})

test('metadata changes do not become evidence or affect the official admission policy', async (t) => {
  const h = await harness(t)
  const input = request()
  const snapshots = []
  for (const claimed of ['allowed', 'denied']) {
    h.calls.length = 0
    input.initialContext.metadata = { assertedAuthorization: claimed, identityEvidence: claimed }
    const result = await h.adapter.execute(input)
    assert.equal(result.response.success, true)
    snapshots.push([...h.calls])
  }
  assert.deepEqual(snapshots[0], snapshots[1])
  assert.deepEqual(h.policyInputs[0], h.policyInputs[1])
  assert.strictEqual(snapshots[0].find(({ name }) => name === 'identity').input.evidence, evidence.identityEvidence)
})

test('Admission policy consumes Authority outputs instead of consumer context or payload', async (t) => {
  const h = await harness(t)
  await h.adapter.execute(request())
  assert.deepEqual(h.policyInputs[0], {
    consumerId: principal.consumerId,
    verifiedPrincipal: principal,
    authorityExecutionContext: {
      consumerPrincipal: principal,
      sessionValidation: session,
      globalIdentityResolution: identity,
      licenseResolution: license,
      capabilityResolutions: [capability],
      workspaceLaunchResolution: workspace,
    },
  })
})

test('admitted context in the official flow comes from the internal factory, not caller payload', async (t) => {
  const h = await harness(t)
  const result = await h.adapter.execute(request())
  assert.equal(result.response.success, true)
  assert.equal(h.factoryCalls(), 1)
  assert.strictEqual(h.observedEnvelope(), h.admittedEnvelope)
  assert.strictEqual(result.response.data.context, h.admittedEnvelope)
  assert.equal(result.response.data.context.systemContext.identity.id, 'internal')
})
