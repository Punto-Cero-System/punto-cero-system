const assert = require('node:assert/strict')
const { test } = require('node:test')
const { createRuntimeConsumerEntry } = require('./fixtures/runtime-persistence.cjs')

const {
  AuthorityOrchestrator,
  consumeAdmittedCoreExecution,
} = require('../../runtime-application/dist/index.js')
const {
  AdmissionService,
  CoreExecutionAdapter,
  RuntimeEvidenceAdapter,
  UnavailableCoreEvidenceProvider,
} = require('../dist/index.js')
const { evidence } = require('./fixtures/core-evidence.cjs')

const principal = {
  consumerId: 'verified-consumer',
  trustStatus: 'trusted',
  scopes: ['runtime.execute'],
  capabilities: [],
}
const session = {
  valid: true,
  sessionReference: 'verified-session',
  principalReference: 'verified-identity',
  expiresAt: '2030-01-01T00:00:00.000Z',
}
const identity = {
  resolved: true,
  consumerId: principal.consumerId,
  consumerIdentityReference: 'verified-identity',
  globalIdentityReference: 'global-identity',
}
const license = { licenseId: 'requested-license', state: 'active', active: true }
const capability = { capabilityId: 'requested-capability', enabled: true }
const workspace = {
  resolved: true,
  session,
  globalIdentityReference: identity.globalIdentityReference,
  workspace: { workspaceId: 'requested-workspace', resolved: true },
  license,
  capability,
  authorization: { decision: 'allowed' },
}

function request() {
  return {
    requestId: 'request',
    consumerId: 'declared-consumer',
    principalReference: 'requested-session',
    credentialReference: 'requested-credential',
    identityReference: 'verified-identity',
    integrationMetadata: { integrationVersion: '1', correlationReference: 'trace' },
    initialContext: {
      licenseId: 'requested-license',
      workspaceId: 'requested-workspace',
      requestedCapabilityIds: ['requested-capability'],
      metadata: { assertedTrusted: true },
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
          capacidad: 'requested-capability',
          destinatario: null,
        },
      },
    },
  }
}

function createHarness(options = {}) {
  const calls = []
  const resolutions = { consumerTrust: principal, session, identity, license, capability, workspace }
  const authorities = {}
  for (const [name, resolution] of Object.entries(resolutions)) {
    const method = name === 'consumerTrust' || name === 'session' ? 'validate' : 'resolve'
    authorities[name] = {
      [method]: async (input) => {
        calls.push({ name, input })
        if (name === options.unavailableAuthority) {
          return { status: 'unavailable', reason: 'authority-unavailable' }
        }
        return { status: 'resolved', resolution }
      },
    }
  }
  const evidenceDependencies = {
    provider: options.provider ?? { getEvidence: async () => ({ status: 'available', evidence }) },
    adapter: new RuntimeEvidenceAdapter(),
    verifier: require('./fixtures/core-evidence.cjs').testVerifier,
  }
  const trust = { validate: async () => principal }
  const orchestrator = new AuthorityOrchestrator(authorities, trust, evidenceDependencies)
  return { authorities, calls, evidenceDependencies, trust, orchestrator }
}

for (const scenario of [
  {
    name: 'identity',
    field: 'consumerIdentityReference',
    resolution: 'globalIdentityResolution',
    evidence: evidence.identityEvidence,
    mutate: (input) => { input.identityReference = 'forged-identity' },
    reference: 'forged-identity',
  },
  {
    name: 'capability',
    field: 'capabilityId',
    resolution: 'capabilityResolutions',
    evidence: evidence.capabilityEvidence,
    mutate: (input) => { input.initialContext.requestedCapabilityIds = ['forged-capability'] },
    reference: 'forged-capability',
  },
  {
    name: 'workspace',
    field: 'workspaceId',
    resolution: 'workspaceLaunchResolution',
    evidence: evidence.workspaceEvidence,
    mutate: (input) => { input.initialContext.workspaceId = 'forged-workspace' },
    reference: 'forged-workspace',
  },
]) {
  test(`untrusted ${scenario.name} reference does not become an Authority resolution`, async () => {
    const harness = createHarness({ unavailableAuthority: scenario.name })
    const input = request()
    scenario.mutate(input)
    const result = await harness.orchestrator.execute(input)
    const authorityCall = harness.calls.find(({ name }) => name === scenario.name)

    assert.equal(result.status, 'unavailable')
    assert.equal(result.authority, scenario.name)
    assert.equal(authorityCall.input[scenario.field], scenario.reference)
    assert.strictEqual(authorityCall.input.evidence, scenario.evidence)
    assert.equal(result.context[scenario.resolution], undefined)
    assert.equal(harness.calls.at(-1).name, scenario.name)
  })
}

test('unavailable evidence stops before all Authorities', async () => {
  const harness = createHarness({ provider: new UnavailableCoreEvidenceProvider() })
  const result = await harness.orchestrator.execute(request())
  assert.equal(result.status, 'unavailable')
  assert.deepEqual(harness.calls, [])
})

test('Admission policy receives simulated Authority resolutions, not consumer context as authority', async (t) => {
  const harness = createHarness()
  let policyInput
  let coreCalls = 0
  const admission = new AdmissionService(() => ({
    systemContext: { identity: {}, organization: {}, workspace: {}, license: {} },
  }))
  const evaluate = admission.policy.evaluate.bind(admission.policy)
  t.mock.method(admission.policy, 'evaluate', (input) => {
    policyInput = input
    return evaluate(input)
  })
  const unexpected = async () => { throw new Error('unexpected service call') }
  const entry = createRuntimeConsumerEntry({
    authorities: harness.authorities,
    evidence: harness.evidenceDependencies,
    adapters: {
      consumerRegistry: { getConsumer: unexpected },
      workspace: { resolveWorkspace: unexpected, getWorkspaceContext: unexpected },
      provisioning: { resolveWorkspace: unexpected },
      capability: { resolveCapability: unexpected },
      authorization: { evaluate: unexpected },
      context: { getContextEnvelope: unexpected },
      license: { getLicense: unexpected },
      coreExecution: new CoreExecutionAdapter({
        executeCore: async () => { coreCalls += 1; return { result: 'simulated' } },
      }, consumeAdmittedCoreExecution),
    },
  }, admission, harness.trust)
  entry.initialize()
  t.after(() => entry.shutdown())

  const input = request()
  const response = await entry.execute(input)
  assert.equal(response.response.kind, 'core-execution')
  assert.equal(coreCalls, 1)
  assert.deepEqual(policyInput, {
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
  assert.deepEqual(response.initialContext, input.initialContext)
})
