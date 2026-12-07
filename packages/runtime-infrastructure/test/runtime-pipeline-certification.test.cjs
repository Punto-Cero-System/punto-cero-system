const assert = require('node:assert/strict')
const { test } = require('node:test')
const { createRuntimeConsumerEntry } = require('./fixtures/runtime-persistence.cjs')

const {
  AuthorityOrchestrator,
  ConsumerTrustValidationError,
} = require('../../runtime-application/dist/index.js')
const { RuntimeExecutionDispatcher } = require('../../runtime-application/dist/orchestration/RuntimeExecutionDispatcher.js')
const { AdmissionService, createAuthorities } = require('../dist/index.js')
const { AdmissionPolicy } = require('../dist/adapters/admission/AdmissionPolicy.js')
const { RuntimeContextAssemblyService } = require('../dist/adapters/admission/RuntimeContextAssemblyService.js')
const { RuntimeEvidenceAdapter } = require('../dist/adapters/core-evidence/RuntimeEvidenceAdapter.js')
const { evidence } = require('./fixtures/core-evidence.cjs')

const principal = {
  consumerId: 'test-consumer',
  trustStatus: 'trusted',
  scopes: ['runtime.execute'],
  capabilities: [],
}
const session = {
  valid: true,
  sessionReference: 'test-session',
  principalReference: 'test-identity',
  expiresAt: '2030-01-01T00:00:00.000Z',
}
const identity = {
  resolved: true,
  consumerId: principal.consumerId,
  consumerIdentityReference: 'test-identity',
  globalIdentityReference: 'test-global-identity',
}
const license = { licenseId: 'test-license', state: 'active', active: true }
const capability = { capabilityId: 'test-capability', enabled: true }
const workspace = {
  resolved: true,
  session,
  globalIdentityReference: identity.globalIdentityReference,
  workspace: { workspaceId: 'test-workspace', resolved: true },
  license,
  capability,
  authorization: { decision: 'allowed' },
}
const request = {
  requestId: 'test-request',
  consumerId: 'caller-consumer',
  principalReference: session.sessionReference,
  credentialReference: 'test-credential',
  identityReference: identity.consumerIdentityReference,
  integrationMetadata: { integrationVersion: 'test' },
  initialContext: {
    licenseId: license.licenseId,
    workspaceId: workspace.workspace.workspaceId,
    requestedCapabilityIds: [capability.capabilityId],
  },
  operation: {
    kind: 'core-execution',
    request: {
      requestId: 'test-operation',
      consumerId: 'caller-consumer',
      timestamp: '2026-01-01T00:00:00.000Z',
      payload: {
        solicitud: { cuerpo: { action: 'test' }, referencia: 'test-operation' },
        referencia_consumidor: 'caller-consumer',
        referencia_identidad: 'caller-identity',
        accion: 'test.action',
        capacidad: capability.capabilityId,
        destinatario: null,
      },
    },
  },
}

function createHarness(t, unavailableStages = [], providerResult = { status: 'available', evidence }) {
  const events = []
  const resolutions = { consumerTrust: principal, session, identity, license, capability, workspace }
  const authorityRequests = {}
  const authorities = {}
  for (const [stage, resolution] of Object.entries(resolutions)) {
    const operation = stage === 'consumerTrust' || stage === 'session' ? 'validate' : 'resolve'
    authorities[stage] = {
      [operation]: async (input) => {
        events.push(stage)
        authorityRequests[stage] = input
        return unavailableStages.includes(stage)
          ? { status: 'unavailable', reason: 'authority-unavailable' }
          : { status: 'resolved', resolution }
      },
    }
  }

  const validator = { validate: async () => principal }
  const evidenceDependencies = {
    provider: {
      getEvidence: async (input) => {
        events.push('provider')
        assert.deepEqual(input, { requestId: request.requestId })
        return providerResult
      },
    },
    adapter: new RuntimeEvidenceAdapter(),
    verifier: require('./fixtures/core-evidence.cjs').testVerifier,
  }
  const adapt = evidenceDependencies.adapter.adapt
  t.mock.method(evidenceDependencies.adapter, 'adapt', function (result) {
    events.push('adapter')
    return adapt.call(this, result)
  })
  const orchestrator = new AuthorityOrchestrator(authorities, validator, evidenceDependencies)
  let orchestrationResult
  const capturedOrchestrator = {
    execute: async (context) => {
      orchestrationResult = await orchestrator.execute(context)
      return orchestrationResult
    },
  }

  let assembled
  const assemble = RuntimeContextAssemblyService.prototype.assemble
  t.mock.method(RuntimeContextAssemblyService.prototype, 'assemble', function (context) {
    events.push('assembly')
    assembled = assemble.call(this, context)
    return assembled
  })

  const policy = new AdmissionPolicy()
  const evaluate = policy.evaluate
  let policyInput
  t.mock.method(policy, 'evaluate', function (input) {
    events.push('policy')
    policyInput = input
    return evaluate.call(this, input)
  })
  const envelope = { systemContext: { identity: {}, organization: {}, workspace: {}, license: {} } }
  const admission = new AdmissionService(() => {
    events.push('envelope')
    return envelope
  }, policy)
  const admitContext = admission.admitContext
  t.mock.method(admission, 'admitContext', async function (input) {
    events.push('admission')
    return admitContext.call(this, input)
  })
  const dispatch = RuntimeExecutionDispatcher.prototype.dispatch
  t.mock.method(RuntimeExecutionDispatcher.prototype, 'dispatch', function (input) {
    events.push('dispatch')
    assert.strictEqual(input.contextEnvelope, envelope)
    return dispatch.call(this, input)
  })

  const executionResult = { result: 'simulated-runtime-execution' }
  let executedRequest
  const unexpected = async () => { throw new Error('unexpected adapter invocation') }
  const entry = createRuntimeConsumerEntry({
    authorities,
    authorityOrchestrator: capturedOrchestrator,
    adapters: {
      consumerRegistry: { getConsumer: unexpected },
      workspace: { resolveWorkspace: unexpected, getWorkspaceContext: unexpected },
      provisioning: { resolveWorkspace: unexpected },
      capability: { resolveCapability: unexpected },
      authorization: { evaluate: unexpected },
      context: { getContextEnvelope: () => { throw new Error('unexpected context lookup') } },
      license: { getLicense: unexpected },
      coreExecution: {
        execute: async (input) => {
          events.push('runtime')
          executedRequest = input
          return executionResult
        },
      },
    },
  }, admission, validator)
  entry.initialize()
  t.after(() => entry.shutdown())

  return {
    entry,
    admission,
    events,
    envelope,
    executionResult,
    orchestrationResult: () => orchestrationResult,
    assembled: () => assembled,
    policyInput: () => policyInput,
    executedRequest: () => executedRequest,
    authorityRequests,
  }
}

test('session unavailable stops before assembly, admission and runtime execution', async (t) => {
  const harness = createHarness(t, ['session'])
  await assert.rejects(harness.entry.execute(request), (error) =>
    error instanceof ConsumerTrustValidationError && error.code === 'unavailable'
  )
  assert.deepEqual(harness.events, ['provider', 'adapter', 'consumerTrust', 'session'])
  assert.equal(harness.orchestrationResult().authority, 'session')
  assert.equal(harness.assembled(), undefined)
  assert.equal(harness.policyInput(), undefined)
  assert.equal(harness.executedRequest(), undefined)
})

test('partial authority evidence is unavailable to admission and cannot start runtime', async (t) => {
  const harness = createHarness(t, ['identity', 'license', 'capability', 'workspace'])
  await assert.rejects(harness.entry.execute(request), (error) =>
    error instanceof ConsumerTrustValidationError && error.code === 'unavailable'
  )
  assert.deepEqual(harness.events, ['provider', 'adapter', 'consumerTrust', 'session', 'identity'])
  const partial = harness.orchestrationResult()
  assert.equal(partial.status, 'unavailable')
  assert.equal(partial.authority, 'identity')
  assert.strictEqual(partial.context.sessionValidation, session)

  // The entry stops on unavailable; exercise admission with the actual partial context separately.
  const result = await harness.admission.admitContext({
    consumerId: principal.consumerId,
    verifiedPrincipal: partial.context.consumerPrincipal,
    authorityExecutionContext: partial.context,
  })
  assert.equal(result.status, 'unavailable')
  assert.strictEqual(harness.assembled().sessionValidation, session)
  assert.equal(harness.assembled().globalIdentityResolution, undefined)
  assert.equal(harness.assembled().licenseResolution, undefined)
  assert.equal(harness.assembled().capabilityResolutions, undefined)
  assert.equal(harness.assembled().workspaceLaunchResolution, undefined)
  assert.strictEqual(harness.policyInput().authorityExecutionContext, harness.assembled())
  assert.deepEqual(harness.events, [
    'provider', 'adapter', 'consumerTrust', 'session', 'identity', 'admission', 'assembly', 'policy',
  ])
  assert.equal(harness.executedRequest(), undefined)
})

test('complete simulated authority evidence reaches assembly, admission and runtime', async (t) => {
  const harness = createHarness(t)
  const response = await harness.entry.execute(request)

  assert.deepEqual(harness.events, [
    'provider', 'adapter', 'consumerTrust', 'session', 'identity', 'license', 'capability', 'workspace',
    'admission', 'assembly', 'policy', 'envelope', 'dispatch', 'runtime',
  ])
  assert.deepEqual(harness.assembled(), {
    consumerPrincipal: principal,
    sessionValidation: session,
    globalIdentityResolution: identity,
    licenseResolution: license,
    capabilityResolutions: [capability],
    workspaceLaunchResolution: workspace,
  })
  assert.strictEqual(harness.policyInput().authorityExecutionContext, harness.assembled())
  assert.equal('credentialReference' in harness.assembled(), false)
  assert.equal('workspaceReference' in harness.assembled(), false)
  assert.equal(response.consumerId, principal.consumerId)
  assert.equal(harness.executedRequest().referencia_consumidor, principal.consumerId)
  assert.equal(harness.executedRequest().referencia_identidad, identity.globalIdentityReference)
  assert.equal(response.response.kind, 'core-execution')
  assert.strictEqual(response.response.execution, harness.executionResult)
})

test('unavailable Core evidence does not enable the existing session authority or runtime', async (t) => {
  assert.deepEqual(await createAuthorities().session.validate({
    requestId: request.requestId,
    sessionReference: session.sessionReference,
    evidence: evidence.sessionEvidence,
  }), { status: 'unavailable', reason: 'authority-unavailable' })

  const harness = createHarness(t, [], { status: 'unavailable', reason: 'authority-unavailable' })
  await assert.rejects(harness.entry.execute(request), (error) =>
    error instanceof ConsumerTrustValidationError && error.code === 'unavailable'
  )
  assert.deepEqual(harness.events, ['provider'])
  assert.equal(harness.assembled(), undefined)
  assert.equal(harness.policyInput(), undefined)
  assert.equal(harness.executedRequest(), undefined)
})

test('complete simulated evidence does not enable the real session placeholder', async () => {
  const authorities = createAuthorities()
  authorities.consumerTrust = { validate: async () => ({ status: 'resolved', resolution: principal }) }
  const orchestrator = new AuthorityOrchestrator(authorities, { validate: async () => principal }, {
    provider: { getEvidence: async () => ({ status: 'available', evidence }) },
    adapter: new RuntimeEvidenceAdapter(),
    verifier: require('./fixtures/core-evidence.cjs').testVerifier,
  })
  const result = await orchestrator.execute(request)
  assert.equal(result.status, 'unavailable')
  assert.equal(result.authority, 'session')
  assert.equal(result.reason, 'authority-unavailable')
})

test('partial Core evidence stops the real pipeline before admission', async (t) => {
  const sessionEvidence = { fixture: 'session' }
  const harness = createHarness(t, [], { status: 'available', evidence: { sessionEvidence } })
  await assert.rejects(harness.entry.execute(request), (error) =>
    error instanceof ConsumerTrustValidationError && error.code === 'unavailable'
  )
  assert.equal(harness.orchestrationResult().authority, 'identity')
  assert.strictEqual(harness.authorityRequests.session.evidence, sessionEvidence)
  assert.equal(harness.orchestrationResult().context.globalIdentityResolution, undefined)
  assert.deepEqual(harness.events, [
    'provider', 'adapter', 'consumerTrust', 'session',
  ])
  assert.equal(harness.assembled(), undefined)
  assert.equal(harness.policyInput(), undefined)
  assert.equal(harness.executedRequest(), undefined)
})

test('complete simulated Core evidence reaches runtime through simulated authorities', async (t) => {
  const harness = createHarness(t)
  const response = await harness.entry.execute(request)
  assert.deepEqual(harness.events, [
    'provider', 'adapter', 'consumerTrust', 'session', 'identity', 'license', 'capability', 'workspace',
    'admission', 'assembly', 'policy', 'envelope', 'dispatch', 'runtime',
  ])
  assert.strictEqual(harness.policyInput().authorityExecutionContext, harness.assembled())
  for (const stage of ['session', 'identity', 'license', 'capability', 'workspace']) {
    assert.strictEqual(harness.authorityRequests[stage].evidence, evidence[`${stage}Evidence`])
  }
  assert.strictEqual(response.response.execution, harness.executionResult)
})

test('missing or failing evidence dependencies fail closed before authorities', async () => {
  let authorityCalls = 0
  let adapterCalls = 0
  const authorities = createAuthorities()
  authorities.consumerTrust = {
    validate: async () => { authorityCalls += 1; throw new Error('unexpected authority') },
  }
  const fakeSuccess = {
    adapt: () => { adapterCalls += 1; return { status: 'available', inputs: {} } },
  }
  const cases = [
    undefined,
    {
      provider: { getEvidence: async () => ({ status: 'unavailable', reason: 'authority-unavailable' }) },
      adapter: fakeSuccess,
    },
    {
      provider: { getEvidence: async () => { throw new Error('provider failed') } },
      adapter: fakeSuccess,
    },
    {
      provider: { getEvidence: async () => ({ status: 'available', evidence: {} }) },
      adapter: { adapt: () => { throw new Error('adapter failed') } },
    },
  ]
  const reasons = [
    'Core evidence provider is not configured',
    'Core evidence is unavailable',
    'Core evidence provider failed',
    'Core evidence adapter failed',
  ]
  for (const [index, dependencies] of cases.entries()) {
    const result = await new AuthorityOrchestrator(authorities, undefined, dependencies).execute(request)
    assert.equal(result.status, 'unavailable')
    assert.equal(result.reason, reasons[index])
  }
  assert.equal(adapterCalls, 0)
  assert.equal(authorityCalls, 0)
})

test('concurrent requests pass only their own provider evidence to authorities', async () => {
  const seen = []
  const authorities = createAuthorities()
  authorities.consumerTrust = { validate: async () => ({ status: 'resolved', resolution: principal }) }
  authorities.session = { validate: async (input) => {
    seen.push([input.requestId, input.evidence])
    return { status: 'unavailable', reason: 'authority-unavailable' }
  } }
  const orchestrator = new AuthorityOrchestrator(authorities, { validate: async () => principal }, {
    provider: { getEvidence: async ({ requestId }) => ({
      status: 'available',
      evidence: { sessionEvidence: { requestId } },
    }) },
    adapter: new RuntimeEvidenceAdapter(),
    verifier: require('./fixtures/core-evidence.cjs').testVerifier,
  })
  const results = await Promise.all(['first', 'second'].map((requestId) =>
    orchestrator.execute({ ...request, requestId })
  ))
  assert.deepEqual(results.map(({ status }) => status), ['unavailable', 'unavailable'])
  assert.deepEqual(seen.sort(([a], [b]) => a.localeCompare(b)), [
    ['first', { requestId: 'first' }],
    ['second', { requestId: 'second' }],
  ])
})
