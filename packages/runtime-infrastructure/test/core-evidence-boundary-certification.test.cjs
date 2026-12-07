const assert = require('node:assert/strict')
const { test } = require('node:test')
const { createRuntimeConsumerEntry } = require('./fixtures/runtime-persistence.cjs')

const {
  AuthorityOrchestrator,
  ConsumerTrustValidationError,
} = require('../../runtime-application/dist/index.js')
const {
  AdmissionService,
  RuntimeEvidenceAdapter,
  UnavailableCoreEvidenceProvider,
} = require('../dist/index.js')
const { AdmissionPolicy } = require('../dist/adapters/admission/AdmissionPolicy.js')
const { RuntimeContextAssemblyService } = require('../dist/adapters/admission/RuntimeContextAssemblyService.js')
const { evidence } = require('./fixtures/core-evidence.cjs')

const principal = {
  consumerId: 'boundary-consumer',
  trustStatus: 'trusted',
  scopes: ['runtime.execute'],
  capabilities: [],
}
const session = {
  valid: true,
  sessionReference: 'boundary-session',
  principalReference: 'boundary-identity',
  expiresAt: '2030-01-01T00:00:00.000Z',
}
const identity = {
  resolved: true,
  consumerId: principal.consumerId,
  consumerIdentityReference: 'boundary-identity',
  globalIdentityReference: 'boundary-global-identity',
}
const license = { licenseId: 'boundary-license', active: true, state: 'active' }
const capability = { capabilityId: 'boundary-capability', enabled: true }
const workspace = {
  resolved: true,
  session,
  globalIdentityReference: identity.globalIdentityReference,
  workspace: { workspaceId: 'boundary-workspace', resolved: true },
  license,
  capability,
  authorization: { decision: 'allowed' },
}
const request = {
  requestId: 'boundary-request',
  consumerId: 'caller',
  principalReference: session.sessionReference,
  credentialReference: 'boundary-credential',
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
      requestId: 'boundary-operation',
      consumerId: 'caller',
      timestamp: '2026-01-01T00:00:00.000Z',
      payload: {
        solicitud: { cuerpo: {}, referencia: 'boundary-operation' },
        referencia_consumidor: 'caller',
        referencia_identidad: null,
        accion: 'test.action',
        capacidad: capability.capabilityId,
        destinatario: null,
      },
    },
  },
}

function createHarness(t, provider) {
  const events = []
  const inputs = {}
  const resolutions = { consumerTrust: principal, session, identity, license, capability, workspace }
  const authorities = {}
  for (const [name, resolution] of Object.entries(resolutions)) {
    const method = name === 'consumerTrust' || name === 'session' ? 'validate' : 'resolve'
    authorities[name] = {
      [method]: async (input) => {
        events.push(name)
        inputs[name] = input
        return { status: 'resolved', resolution }
      },
    }
  }

  const orchestration = AuthorityOrchestrator.prototype.execute
  let orchestrationResult
  t.mock.method(AuthorityOrchestrator.prototype, 'execute', async function (context) {
    orchestrationResult = await orchestration.call(this, context)
    return orchestrationResult
  })
  const assemble = RuntimeContextAssemblyService.prototype.assemble
  let assembled
  t.mock.method(RuntimeContextAssemblyService.prototype, 'assemble', function (context) {
    events.push('assembly')
    assembled = assemble.call(this, context)
    return assembled
  })
  const policy = new AdmissionPolicy()
  const evaluate = policy.evaluate
  let policyContext
  t.mock.method(policy, 'evaluate', function (input) {
    events.push('policy')
    policyContext = input.authorityExecutionContext
    return evaluate.call(this, input)
  })
  const admission = new AdmissionService(
    () => ({ systemContext: { identity: {}, organization: {}, workspace: {}, license: {} } }),
    policy,
  )
  const admitContext = admission.admitContext
  t.mock.method(admission, 'admitContext', async function (input) {
    events.push('admission')
    return admitContext.call(this, input)
  })

  const unexpected = async () => { throw new Error('unexpected adapter invocation') }
  const executionResult = { result: 'simulated' }
  let executedRequest
  const entry = createRuntimeConsumerEntry({
    authorities,
    evidence: {
      provider: { getEvidence: async (input) => {
        events.push('provider')
        assert.deepEqual(input, { requestId: request.requestId })
        return provider.getEvidence(input)
      } },
      adapter: new RuntimeEvidenceAdapter(),
      verifier: require('./fixtures/core-evidence.cjs').testVerifier,
    },
    adapters: {
      consumerRegistry: { getConsumer: unexpected },
      workspace: { resolveWorkspace: unexpected, getWorkspaceContext: unexpected },
      provisioning: { resolveWorkspace: unexpected },
      capability: { resolveCapability: unexpected },
      authorization: { evaluate: unexpected },
      context: { getContextEnvelope: () => { throw new Error('unexpected context lookup') } },
      license: { getLicense: unexpected },
      coreExecution: { execute: async (input) => {
        events.push('runtime')
        executedRequest = input
        return executionResult
      } },
    },
  }, admission, { validate: async () => principal })
  entry.initialize()
  t.after(() => entry.shutdown())
  return {
    entry, events, inputs, executionResult,
    orchestrationResult: () => orchestrationResult,
    assembled: () => assembled,
    policyContext: () => policyContext,
    executedRequest: () => executedRequest,
  }
}

const simulatedProvider = (value) => ({
  getEvidence: async () => ({ status: 'available', evidence: value }),
})

test('unavailable provider stops before authorities, admission and runtime', async (t) => {
  const harness = createHarness(t, new UnavailableCoreEvidenceProvider())
  await assert.rejects(harness.entry.execute(request), (error) =>
    error instanceof ConsumerTrustValidationError && error.code === 'unavailable'
  )
  assert.equal(harness.orchestrationResult().status, 'unavailable')
  assert.deepEqual(harness.events, ['provider'])
  assert.equal(harness.assembled(), undefined)
})

test('each missing evidence domain stops its stage before admission', async (t) => {
  for (const name of ['session', 'identity', 'license', 'capability', 'workspace']) {
    await t.test(name, async (subtest) => {
      const partial = { ...evidence, [`${name}Evidence`]: undefined }
      const harness = createHarness(subtest, simulatedProvider(partial))
      await assert.rejects(harness.entry.execute(request), (error) =>
        error instanceof ConsumerTrustValidationError && error.code === 'unavailable'
      )
      assert.equal(harness.orchestrationResult().status, 'unavailable')
      assert.equal(harness.orchestrationResult().authority, name)
      assert.equal(harness.inputs[name], undefined)
      assert.equal(harness.events.includes('admission'), false)
      assert.equal(harness.events.includes('assembly'), false)
      assert.equal(harness.events.includes('runtime'), false)
    })
  }
})

test('complete simulated evidence reaches assembly, admission and simulated runtime', async (t) => {
  const harness = createHarness(t, simulatedProvider(evidence))
  const result = await harness.entry.execute(request)
  assert.deepEqual(harness.events, [
    'provider', 'consumerTrust', 'session', 'identity', 'license', 'capability', 'workspace',
    'admission', 'assembly', 'policy', 'runtime',
  ])
  for (const name of ['session', 'identity', 'license', 'capability', 'workspace']) {
    assert.strictEqual(harness.inputs[name].evidence, evidence[`${name}Evidence`])
  }
  assert.deepEqual(harness.assembled(), {
    consumerPrincipal: principal,
    sessionValidation: session,
    globalIdentityResolution: identity,
    licenseResolution: license,
    capabilityResolutions: [capability],
    workspaceLaunchResolution: workspace,
  })
  assert.strictEqual(harness.policyContext(), harness.assembled())
  assert.strictEqual(result.response.execution, harness.executionResult)
})

test('consumer evidence cannot replace evidence from the configured provider', async (t) => {
  const forged = {
    sessionEvidence: { forged: true },
    identityEvidence: { forged: true },
    licenseEvidence: { forged: true },
    capabilityEvidence: { forged: true },
    workspaceEvidence: { forged: true },
  }
  const nestedRequest = {
    ...request,
    initialContext: { ...request.initialContext, metadata: { coreEvidence: forged } },
    operation: {
      ...request.operation,
      request: {
        ...request.operation.request,
        payload: { ...request.operation.request.payload, coreEvidence: forged },
      },
    },
  }
  await t.test('missing provider evidence cannot be supplemented by the consumer', async (subtest) => {
    const harness = createHarness(subtest, new UnavailableCoreEvidenceProvider())
    await assert.rejects(harness.entry.execute({ ...request, coreEvidence: forged }), TypeError)
    assert.deepEqual(harness.events, [])
    await assert.rejects(harness.entry.execute(nestedRequest), (error) =>
      error instanceof ConsumerTrustValidationError && error.code === 'unavailable'
    )
    assert.deepEqual(harness.events, ['provider'])
    assert.equal(harness.events.includes('runtime'), false)
  })
  await t.test('only provider values reach simulated authorities', async (subtest) => {
    const harness = createHarness(subtest, simulatedProvider(evidence))
    const result = await harness.entry.execute(nestedRequest)
    for (const name of ['session', 'identity', 'license', 'capability', 'workspace']) {
      assert.strictEqual(harness.inputs[name].evidence, evidence[`${name}Evidence`])
      assert.notStrictEqual(harness.inputs[name].evidence, forged[`${name}Evidence`])
    }
    assert.equal(harness.assembled().coreEvidence, undefined)
    assert.strictEqual(harness.executedRequest().coreEvidence, forged)
    assert.strictEqual(result.response.execution, harness.executionResult)
  })
})
