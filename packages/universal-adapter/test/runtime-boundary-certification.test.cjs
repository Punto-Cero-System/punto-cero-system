const assert = require('node:assert/strict')
const { test } = require('node:test')

const {
  ConsumerTrustValidationError,
  consumeAdmittedCoreExecution,
  createRuntimeApplication,
} = require('punto-cero-runtime-application')
const { createRuntimeConsumerEntry } = require('../../runtime-infrastructure/test/fixtures/runtime-persistence.cjs')
const {
  AdmissionService,
  CoreExecutionAdapter,
  RuntimeEvidenceAdapter,
  UnavailableCoreEvidenceProvider,
} = require('punto-cero-runtime-infrastructure')
const { RuntimeBridge, RuntimeServiceAdapter } = require('../../runtime-bridge/dist/index.js')
const { evidence } = require('../../runtime-infrastructure/test/fixtures/core-evidence.cjs')
const { RuntimeUniversalAdapter } = require('../dist/index.js')

const principal = {
  consumerId: 'verified-consumer',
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
const capability = { capabilityId: 'test.capability', enabled: true }
const workspace = {
  resolved: true,
  session,
  globalIdentityReference: identity.globalIdentityReference,
  workspace: { workspaceId: 'workspace', resolved: true },
  license,
  capability,
  authorization: { decision: 'allowed' },
}
const systemContext = { identity: {}, organization: {}, workspace: {}, license: {} }

function request() {
  return {
    requestId: 'consumer-request',
    consumerId: 'caller',
    principalReference: 'session',
    credentialReference: 'credential',
    integrationMetadata: { integrationVersion: 'test' },
    initialContext: {
      licenseId: 'license',
      workspaceId: 'workspace',
      requestedCapabilityIds: [capability.capabilityId],
    },
    operation: {
      kind: 'core-execution',
      request: {
        requestId: 'operation',
        timestamp: '2026-01-01T00:00:00.000Z',
        payload: {
          solicitud: { cuerpo: {}, referencia: null },
          referencia_consumidor: null,
          referencia_identidad: null,
          accion: 'test.action',
          capacidad: capability.capabilityId,
          destinatario: null,
        },
      },
    },
  }
}

async function createHarness(t, options = {}) {
  const events = []
  const resolutions = { consumerTrust: principal, session, identity, license, capability, workspace }
  const authorities = {}
  for (const [name, resolution] of Object.entries(resolutions)) {
    const method = name === 'consumerTrust' || name === 'session' ? 'validate' : 'resolve'
    authorities[name] = {
      [method]: async (input) => {
        events.push(name)
        if (options.onAuthority) options.onAuthority(name, input)
        return { status: 'resolved', resolution }
      },
    }
  }
  const coreAdapter = new CoreExecutionAdapter({
    executeCore: async (input) => {
      events.push('core')
      return { result: 'simulated', consumer: input.referencia_consumidor }
    },
  }, consumeAdmittedCoreExecution)
  const dependencies = {
    authorities,
    evidence: {
      provider: {
        getEvidence: async (input) => {
          events.push('provider')
          return (options.provider ?? { getEvidence: async () => ({ status: 'available', evidence }) })
            .getEvidence(input)
        },
      },
      adapter: new RuntimeEvidenceAdapter(),
      verifier: require('../../runtime-infrastructure/test/fixtures/core-evidence.cjs').testVerifier,
    },
    adapters: {
      consumerRegistry: { getConsumer: async () => ({ resolved: true }) },
      workspace: {
        resolveWorkspace: async (workspaceId) => {
          events.push('bridge-workspace')
          return { workspaceId, resolved: true }
        },
        getWorkspaceContext: async () => ({ source: 'simulated-service' }),
      },
      provisioning: { resolveWorkspace: async () => ({ resolved: false }) },
      capability: { resolveCapability: async () => capability },
      authorization: { evaluate: async () => ({ decision: 'denied' }) },
      context: { getContextEnvelope: () => ({ systemContext }) },
      license: { getLicense: async () => license },
      coreExecution: coreAdapter,
    },
  }
  const admission = new AdmissionService(() => ({ systemContext }))
  const admit = admission.admitContext.bind(admission)
  t.mock.method(admission, 'admitContext', (input) => {
    events.push('admission')
    if (options.onAdmission) options.onAdmission(input)
    return admit(input)
  })
  const evaluate = admission.policy.evaluate.bind(admission.policy)
  t.mock.method(admission.policy, 'evaluate', (input) => {
    if (options.onPolicy) options.onPolicy(input)
    return evaluate(input)
  })
  const entry = createRuntimeConsumerEntry(dependencies, admission, {
    validate: async () => principal,
  })
  const adapter = new RuntimeUniversalAdapter({
    initialize: async () => {},
    getMetadata: () => ({ consumerId: 'caller', type: 'test', version: '1', status: 'connected' }),
    getCapabilities: () => ['untrusted.capability'],
    getStatus: () => 'connected',
  }, entry)
  await adapter.initialize()
  t.after(() => adapter.shutdown())
  return { adapter, entry, coreAdapter, dependencies, events }
}

function unavailable(error) {
  return error instanceof ConsumerTrustValidationError && error.code === 'unavailable'
}

test('Universal Adapter carries a complete request through the admitted Core boundary', async (t) => {
  const harness = await createHarness(t)
  const response = await harness.adapter.execute(request())

  assert.equal(response.consumerId, principal.consumerId)
  assert.deepEqual(response.response.execution, { result: 'simulated', consumer: principal.consumerId })
  assert.deepEqual(harness.events, [
    'provider', 'consumerTrust', 'session', 'identity', 'license',
    'capability', 'workspace', 'admission', 'core',
  ])
})

test('incomplete consumer contracts fail before evidence lookup', async (t) => {
  const harness = await createHarness(t)
  for (const key of ['principalReference', 'credentialReference', 'integrationMetadata', 'operation']) {
    const incomplete = request()
    delete incomplete[key]
    await assert.rejects(harness.adapter.execute(incomplete), /Invalid consumer integration request/)
  }
  assert.deepEqual(harness.events, [])
})

test('Universal Adapter preserves fail-closed evidence and capability binding', async (t) => {
  const missing = await createHarness(t, { provider: new UnavailableCoreEvidenceProvider() })
  await assert.rejects(missing.adapter.execute(request()), unavailable)
  assert.deepEqual(missing.events, ['provider'])

  const mismatch = await createHarness(t)
  const forged = request()
  forged.operation.request.payload.capacidad = 'untrusted.capability'
  await assert.rejects(mismatch.adapter.execute(forged), (error) =>
    error instanceof ConsumerTrustValidationError && error.code === 'rejected')
  assert.equal(mismatch.events.includes('admission'), false)
  assert.equal(mismatch.events.includes('core'), false)
})

test('direct Application and Core adapter calls cannot skip admission', async (t) => {
  const harness = await createHarness(t)
  const application = createRuntimeApplication(harness.dependencies)
  application.initialize()
  t.after(() => application.shutdown())
  const operation = request().operation
  assert.throws(() => application.execute(operation), unavailable)
  assert.throws(() => harness.coreAdapter.execute(operation.request.payload), /Core execution was not admitted/)
  assert.deepEqual(harness.events, [])
})

test('a caller holding Consumer Entry can bypass Universal Adapter but not its pipeline', async (t) => {
  const harness = await createHarness(t)
  const response = await harness.entry.execute(request())
  assert.equal(response.response.kind, 'core-execution')
  assert.deepEqual(harness.events, [
    'provider', 'consumerTrust', 'session', 'identity', 'license',
    'capability', 'workspace', 'admission', 'core',
  ])
})

test('admitted workspace operation reaches Runtime Bridge through Universal Adapter', async (t) => {
  const harness = await createHarness(t)
  const input = request()
  input.operation = {
    kind: 'workspace-context',
    request: {
      requestId: 'workspace-operation',
      timestamp: '2026-01-01T00:00:00.000Z',
      payload: { workspaceId: 'workspace' },
    },
  }
  const response = await harness.adapter.execute(input)
  assert.equal(response.response.success, true)
  assert.deepEqual(response.response.data.workspaceContext, { source: 'simulated-service' })
  assert.ok(harness.events.indexOf('bridge-workspace') > harness.events.indexOf('admission'))
  assert.equal(harness.events.includes('core'), false)
})

test('public Runtime Bridge can query injected services without admission', async (t) => {
  const harness = await createHarness(t)
  const bridge = new RuntimeBridge(new RuntimeServiceAdapter(harness.dependencies.adapters))
  const response = await bridge.resolveWorkspaceContext({
    requestId: 'direct-bridge',
    timestamp: '2026-01-01T00:00:00.000Z',
    payload: { workspaceId: 'workspace' },
  })
  assert.equal(response.success, true)
  assert.deepEqual(harness.events, ['bridge-workspace'])
})

test('Bridge queries only their bound services without reaching Core or admission', async () => {
  const calls = []
  const bindings = {
    consumerRegistry: { getConsumer: async (id) => {
      calls.push(['consumer', id])
      return { resolved: true }
    } },
    context: { getContextEnvelope: () => {
      calls.push(['context'])
      return { systemContext }
    } },
    workspace: {
      resolveWorkspace: async (id) => {
        calls.push(['workspace', id])
        return { workspaceId: id, resolved: true }
      },
      getWorkspaceContext: async (id) => {
        calls.push(['workspace-context', id])
        return { workspaceId: id }
      },
    },
    capability: { resolveCapability: async (id) => {
      calls.push(['capability', id])
      return { capabilityId: id, enabled: true }
    } },
    license: { getLicense: async (id) => {
      calls.push(['license', id])
      return { licenseId: id, active: true }
    } },
    coreExecution: { execute: () => { throw new Error('unexpected Core execution') } },
    authorization: { evaluate: () => { throw new Error('unexpected authorization') } },
    provisioning: { resolveWorkspace: () => { throw new Error('unexpected provisioning') } },
  }
  const bridge = new RuntimeBridge(new RuntimeServiceAdapter(bindings))
  const envelope = (payload) => ({ requestId: 'query', timestamp: '2026-01-01T00:00:00.000Z', payload })

  assert.equal((await bridge.resolveConsumerContext(envelope({ consumerId: 'consumer' }))).success, true)
  assert.equal((await bridge.resolveWorkspaceContext(envelope({ workspaceId: 'workspace' }))).success, true)
  assert.equal((await bridge.resolveCapabilities(envelope({ capabilityIds: ['capability'] }))).success, true)
  assert.equal((await bridge.resolveLicenseContext(envelope({ licenseId: 'license' }))).success, true)
  assert.deepEqual(calls, [
    ['consumer', 'consumer'], ['context'], ['workspace', 'workspace'],
    ['workspace-context', 'workspace'], ['capability', 'capability'], ['license', 'license'],
  ])
})

test('Universal Adapter context helpers do not bypass the Entry authority pipeline', async (t) => {
  const harness = await createHarness(t)
  const envelope = (payload) => ({
    requestId: 'query',
    consumerId: 'consumer',
    timestamp: '2026-01-01T00:00:00.000Z',
    payload,
  })

  await assert.rejects(harness.adapter.getSystemContext(envelope({ consumerId: 'consumer' })), unavailable)
  await assert.rejects(harness.adapter.getWorkspaceContext(envelope({ workspaceId: 'workspace' })), unavailable)
  await assert.rejects(harness.adapter.getLicenseContext(envelope({ licenseId: 'license' })), unavailable)
  await assert.rejects(harness.adapter.getCapabilityContext(envelope({ capabilityIds: ['capability'] })), unavailable)
  assert.deepEqual(harness.events, [])
})

test('consumer context selects references but is not projected into authority results', async (t) => {
  const authorityInputs = {}
  let admissionInput
  let policyInput
  const harness = await createHarness(t, {
    onAuthority: (name, input) => { authorityInputs[name] = input },
    onAdmission: (input) => { admissionInput = input },
    onPolicy: (input) => { policyInput = input },
  })
  const input = request()
  input.identityReference = 'caller-identity'
  input.initialContext.identityId = 'forged-identity'
  input.initialContext.tenantId = 'forged-tenant'
  input.initialContext.workspaceId = 'caller-workspace'
  input.initialContext.metadata = {
    identity: { resolved: true, globalIdentityReference: 'forged-identity' },
    capability: { capabilityId: 'forged-capability', enabled: true },
    workspace: { workspaceId: 'forged-workspace', resolved: true },
  }

  const response = await harness.adapter.execute(input)
  assert.equal(response.response.kind, 'core-execution')
  assert.deepEqual(response.initialContext, input.initialContext)
  assert.equal(authorityInputs.identity.consumerIdentityReference, 'caller-identity')
  assert.equal(authorityInputs.workspace.workspaceId, 'caller-workspace')
  assert.equal(authorityInputs.capability.capabilityId, capability.capabilityId)
  assert.strictEqual(authorityInputs.identity.evidence, evidence.identityEvidence)
  assert.strictEqual(authorityInputs.capability.evidence, evidence.capabilityEvidence)
  assert.strictEqual(authorityInputs.workspace.evidence, evidence.workspaceEvidence)
  assert.deepEqual(admissionInput.initialContext, {})
  assert.deepEqual(policyInput.authorityExecutionContext.globalIdentityResolution, identity)
  assert.deepEqual(policyInput.authorityExecutionContext.capabilityResolutions, [capability])
  assert.deepEqual(policyInput.authorityExecutionContext.workspaceLaunchResolution, workspace)
  assert.equal(harness.events.includes('core'), true)
})

test('changing informational metadata leaves authority inputs and admission policy unchanged', async (t) => {
  const snapshots = []
  let inputs = {}
  let policyInput
  const harness = await createHarness(t, {
    onAuthority: (name, input) => { inputs[name] = input },
    onPolicy: (input) => { policyInput = input },
  })
  const input = request()
  for (const metadata of [
    { integrationVersion: '1', source: 'first', correlationReference: 'first' },
    { integrationVersion: '2', source: 'second', correlationReference: 'second' },
  ]) {
    inputs = {}
    input.integrationMetadata = metadata
    input.initialContext.metadata = { declaredIdentity: metadata.source, enabled: true }
    const response = await harness.adapter.execute(input)
    assert.equal(response.response.kind, 'core-execution')
    assert.deepEqual(response.initialContext.metadata, input.initialContext.metadata)
    snapshots.push({ inputs, policyInput })
  }
  assert.deepEqual(snapshots[0], snapshots[1])
})

test('forged context cannot replace unavailable Core evidence', async (t) => {
  const harness = await createHarness(t, { provider: new UnavailableCoreEvidenceProvider() })
  const input = request()
  input.initialContext.metadata = {
    identity: { resolved: true },
    capability: { enabled: true },
    workspace: { resolved: true },
  }
  await assert.rejects(harness.adapter.execute(input), unavailable)
  assert.deepEqual(harness.events, ['provider'])
})

test('direct Bridge capability query is not evidence of an admitted consumer', async (t) => {
  const harness = await createHarness(t, { provider: new UnavailableCoreEvidenceProvider() })
  harness.dependencies.adapters.capability.resolveCapability = async (capabilityId) => {
    harness.events.push('direct-capability-service')
    return { capabilityId, enabled: true }
  }
  const bridge = new RuntimeBridge(new RuntimeServiceAdapter(harness.dependencies.adapters))
  const result = await bridge.resolveCapabilities({
    requestId: 'direct-query',
    timestamp: '2026-01-01T00:00:00.000Z',
    payload: { capabilityIds: ['caller-capability'] },
  })

  assert.equal(result.success, true)
  assert.deepEqual(result.data, [{ capabilityId: 'caller-capability', enabled: true }])
  assert.deepEqual(harness.events, ['direct-capability-service'])
})
