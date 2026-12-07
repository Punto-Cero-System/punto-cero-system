const assert = require('node:assert/strict')
const { test } = require('node:test')
const { createRuntimeConsumerEntry } = require('./fixtures/runtime-persistence.cjs')

const {
  ConsumerTrustValidationError,
  RuntimeApplication,
  RuntimeOrchestrator,
  consumeAdmittedCoreExecution,
  createRuntimeApplication,
} = require('../../runtime-application/dist/index.js')
const { RuntimeExecutionDispatcher } = require('../../runtime-application/dist/orchestration/RuntimeExecutionDispatcher.js')
const bindingValidator = require('../../runtime-application/dist/orchestration/CapabilityBindingValidator.js')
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
    consumerId: 'untrusted-consumer',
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

function createHarness(t, options = {}) {
  const events = []
  const resolutions = { consumerTrust: principal, session, identity, license, capability, workspace }
  const authorities = {}
  for (const [name, resolution] of Object.entries(resolutions)) {
    const method = name === 'consumerTrust' || name === 'session' ? 'validate' : 'resolve'
    authorities[name] = {
      [method]: async () => {
        events.push(name)
        return { status: 'resolved', resolution }
      },
    }
  }

  const unexpected = async () => { throw new Error('unexpected adapter invocation') }
  const provider = options.provider ?? {
    getEvidence: async () => ({ status: 'available', evidence }),
  }
  let coreRequest
  const coreAdapter = new CoreExecutionAdapter({
    executeCore: async (input) => {
      events.push('runtime')
      coreRequest = input
      return { result: 'simulated' }
    },
  }, consumeAdmittedCoreExecution)
  const dependencies = {
    authorities,
    evidence: {
      provider: { getEvidence: async (input) => {
        events.push('provider')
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
      authorization: { evaluate: async () => {
        events.push('authorization')
        return { decision: 'allowed' }
      } },
      context: { getContextEnvelope: () => { throw new Error('unexpected context lookup') } },
      license: { getLicense: unexpected },
      coreExecution: options.skipAdapter
        ? { execute: async (input) => {
            events.push('runtime')
            coreRequest = input
            if (options.failCore) throw new Error('simulated core failure')
            return { result: 'simulated' }
          } }
        : coreAdapter,
    },
  }
  const admission = new AdmissionService(() => ({ systemContext }))
  const admit = admission.admitContext.bind(admission)
  let admittedOperation
  t.mock.method(admission, 'admitContext', async (input) => {
    events.push('admission')
    admittedOperation = input.operation
    return options.rejectAdmission
      ? { status: 'rejected', reason: 'test rejection', resolutions: [] }
      : admit(input)
  })

  const entry = createRuntimeConsumerEntry(dependencies, admission, {
    validate: async () => principal,
  })
  entry.initialize()
  const application = createRuntimeApplication(dependencies)
  application.initialize()
  t.after(() => { entry.shutdown(); application.shutdown() })
  return {
    entry, application, coreAdapter, events,
    admittedOperation: () => admittedOperation,
    coreRequest: () => coreRequest,
  }
}

function unavailable(error) {
  return error instanceof ConsumerTrustValidationError && error.code === 'unavailable'
}

test('admitted pipeline reaches simulated runtime and its operation cannot be replayed', async (t) => {
  const harness = createHarness(t)
  const validateBinding = bindingValidator.validateCapabilityBinding
  t.mock.method(bindingValidator, 'validateCapabilityBinding', (...args) => {
    harness.events.push('binding')
    return validateBinding(...args)
  })
  const dispatch = RuntimeExecutionDispatcher.prototype.dispatch
  t.mock.method(RuntimeExecutionDispatcher.prototype, 'dispatch', function (input) {
    harness.events.push('dispatcher')
    return dispatch.call(this, input)
  })
  const executeApplication = RuntimeApplication.prototype.execute
  t.mock.method(RuntimeApplication.prototype, 'execute', function (operation) {
    harness.events.push('application')
    return executeApplication.call(this, operation)
  })
  const executeOrchestrator = RuntimeOrchestrator.prototype.execute
  t.mock.method(RuntimeOrchestrator.prototype, 'execute', function (operation) {
    harness.events.push('orchestrator')
    return executeOrchestrator.call(this, operation)
  })

  const result = await harness.entry.execute(request())
  assert.equal(result.response.kind, 'core-execution')
  assert.deepEqual(harness.events, [
    'provider', 'consumerTrust', 'session', 'identity', 'license', 'capability',
    'workspace', 'binding', 'admission', 'dispatcher', 'application', 'orchestrator', 'runtime',
  ])
  assert.throws(() => harness.application.execute(harness.admittedOperation()), unavailable)
  assert.throws(() => harness.application.orchestrator.execute(harness.admittedOperation()), unavailable)
  assert.throws(() => harness.coreAdapter.execute(harness.coreRequest()), /Core execution was not admitted/)
})

test('an admitted operation cannot authorize a different operation during dispatch', async (t) => {
  const harness = createHarness(t)
  const dispatch = RuntimeExecutionDispatcher.prototype.dispatch
  let attempted = false
  t.mock.method(RuntimeExecutionDispatcher.prototype, 'dispatch', function (input) {
    const otherOperation = {
      ...input.operation,
      request: { ...input.operation.request, payload: { ...input.operation.request.payload } },
    }
    assert.deepEqual(otherOperation, input.operation)
    assert.notStrictEqual(otherOperation, input.operation)
    assert.throws(() => this.application.execute(otherOperation), unavailable)
    assert.throws(() => this.application.orchestrator.execute(otherOperation), unavailable)
    assert.throws(() => this.application.orchestrator.execute(input.operation), unavailable)
    attempted = true
    return dispatch.call(this, input)
  })

  const result = await harness.entry.execute(request())
  assert.equal(attempted, true)
  assert.equal(result.response.kind, 'core-execution')
  assert.equal(harness.events.filter((event) => event === 'runtime').length, 1)
})

test('application, orchestrator and dispatcher refuse direct execution', (t) => {
  const harness = createHarness(t)
  const operation = request().operation
  assert.throws(() => harness.application.execute(operation), unavailable)
  assert.throws(() => harness.application.orchestrator.execute(operation), unavailable)

  const dispatcher = new RuntimeExecutionDispatcher(harness.application, {
    run: (_context, callback) => callback(),
    getCurrent: () => undefined,
  })
  assert.throws(() => dispatcher.dispatch({
    operation,
    requestId: 'direct',
    contextEnvelope: { systemContext },
  }), unavailable)
  assert.deepEqual(harness.events, [])
})

test('consumer-supplied admission markers cannot start the pipeline or execute directly', async (t) => {
  const harness = createHarness(t, { provider: new UnavailableCoreEvidenceProvider() })
  const forged = request()
  forged.operation.admitted = true
  forged.operation.request.payload.admission = { status: 'admitted' }
  forged.initialContext.metadata = { admitted: true }

  await assert.rejects(harness.entry.execute(forged), unavailable)
  assert.throws(() => harness.application.execute(forged.operation), unavailable)
  assert.throws(() => harness.application.orchestrator.execute(forged.operation), unavailable)
  assert.deepEqual(harness.events, ['provider'])
})

test('rejected admission does not issue an execution signal', async (t) => {
  const harness = createHarness(t, { rejectAdmission: true })
  const result = await harness.entry.execute(request())
  assert.equal(result.response.success, false)
  assert.equal(result.response.error, 'test rejection')
  assert.throws(() => harness.application.execute(harness.admittedOperation()), unavailable)
  assert.equal(harness.events.includes('runtime'), false)
})

test('authorization from consumer is unavailable before authorities and admission', async (t) => {
  const harness = createHarness(t)
  const forged = request()
  forged.operation = {
    kind: 'authorization',
    request: {
      requestId: 'authorization',
      timestamp: '2026-01-01T00:00:00.000Z',
      payload: {
        context: { contextId: 'caller', identityId: 'caller', tenantId: 'caller' },
        capability: capability.capabilityId,
        resource: 'caller-resource',
      },
    },
  }
  await assert.rejects(harness.entry.execute(forged), unavailable)
  assert.deepEqual(harness.events, [])
})

test('core execution adapter rejects direct requests with or without the verifier', () => {
  let calls = 0
  const client = { executeCore: async () => { calls += 1; return { result: 'simulated' } } }
  const input = request().operation.request.payload
  const unconfigured = new CoreExecutionAdapter(client)
  const configured = new CoreExecutionAdapter(client, consumeAdmittedCoreExecution)
  assert.throws(() => unconfigured.execute(input), /Core execution was not admitted/)
  assert.throws(() => configured.execute(input), /Core execution was not admitted/)
  assert.equal(calls, 0)
})

test('a core admission signal cannot authorize another request', async (t) => {
  const harness = createHarness(t)
  const execute = CoreExecutionAdapter.prototype.execute
  let attempted = false
  t.mock.method(CoreExecutionAdapter.prototype, 'execute', function (input) {
    const otherRequest = { ...input }
    assert.deepEqual(otherRequest, input)
    assert.notStrictEqual(otherRequest, input)
    assert.throws(() => execute.call(this, otherRequest), /Core execution was not admitted/)
    attempted = true
    return execute.call(this, input)
  })

  const result = await harness.entry.execute(request())
  assert.equal(attempted, true)
  assert.equal(result.response.kind, 'core-execution')
  assert.equal(harness.events.filter((event) => event === 'runtime').length, 1)
})

test('a port that does not consume admission cannot leave a reusable core signal', async (t) => {
  const harness = createHarness(t, { skipAdapter: true })
  const result = await harness.entry.execute(request())
  assert.equal(result.response.kind, 'core-execution')
  assert.throws(() => harness.coreAdapter.execute(harness.coreRequest()), /Core execution was not admitted/)
  assert.equal(harness.events.filter((event) => event === 'runtime').length, 1)
})

test('a failed core port revokes an unconsumed signal', async (t) => {
  const harness = createHarness(t, { skipAdapter: true, failCore: true })
  await assert.rejects(harness.entry.execute(request()), /simulated core failure/)
  assert.throws(() => harness.coreAdapter.execute(harness.coreRequest()), /Core execution was not admitted/)
})
