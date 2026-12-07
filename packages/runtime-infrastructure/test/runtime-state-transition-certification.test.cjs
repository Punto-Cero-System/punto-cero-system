const assert = require('node:assert/strict')
const { test } = require('node:test')
const { createRuntimeConsumerEntry } = require('./fixtures/runtime-persistence.cjs')

const {
  ConsumerTrustValidationError,
  AuthorityOrchestrator,
  RuntimeApplication,
  RuntimeOrchestrator,
  consumeAdmittedCoreExecution,
  createRuntimeApplication,
} = require('../../runtime-application/dist/index.js')
const { RuntimeExecutionDispatcher } = require('../../runtime-application/dist/orchestration/RuntimeExecutionDispatcher.js')
const binding = require('../../runtime-application/dist/orchestration/CapabilityBindingValidator.js')
const { RuntimeUniversalAdapter } = require('../../universal-adapter/dist/index.js')
const {
  AdmissionService,
  CoreExecutionAdapter,
  RuntimeEvidenceAdapter,
  UnavailableCoreEvidenceProvider,
  createAuthorities,
} = require('../dist/index.js')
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
      metadata: { admitted: true, identityEvidence: 'forged' },
    },
    operation: {
      kind: 'core-execution',
      request: {
        requestId: 'operation',
        timestamp: '2026-01-01T00:00:00.000Z',
        payload: {
          solicitud: { cuerpo: { admitted: true }, referencia: null },
          referencia_consumidor: 'caller',
          referencia_identidad: 'forged',
          accion: 'test.action',
          capacidad: 'capability',
          destinatario: null,
        },
      },
    },
  }
}

async function harness(t, options = {}) {
  const events = []
  const inputs = {}
  let factoryCalls = 0
  let admittedOperation
  let coreInput
  const envelope = options.envelope ?? { systemContext: { identity: {}, organization: {}, workspace: {}, license: {} } }
  const values = { consumerTrust: principal, session, identity, license, capability, workspace }
  const real = options.realAuthorities ? createAuthorities() : undefined
  const authorities = {}
  for (const [name, resolution] of Object.entries(values)) {
    const method = name === 'consumerTrust' || name === 'session' ? 'validate' : 'resolve'
    authorities[name] = {
      [method]: async (input) => {
        events.push(name)
        inputs[name] = input
        if (real) return real[name][method](input)
        if (name === 'workspace' && options.rejectWorkspace) {
          return { status: 'resolved', resolution: { ...workspace, resolved: false } }
        }
        return name === options.unavailableAuthority
          ? { status: 'unavailable', reason: 'authority-unavailable' }
          : { status: 'resolved', resolution }
      },
    }
  }
  const provider = options.provider ?? { getEvidence: async () => ({ status: 'available', evidence }) }
  const unexpected = async () => { throw new Error('unexpected service call') }
  const dependencies = {
    authorities,
    evidence: {
      provider: { getEvidence: async (input) => {
        events.push('evidence')
        inputs.provider = input
        return provider.getEvidence(input)
      } },
      adapter: new RuntimeEvidenceAdapter(),
      verifier: options.withoutVerifier ? undefined : (options.verifier ?? require('./fixtures/core-evidence.cjs').testVerifier),
    },
    adapters: {
      consumerRegistry: { getConsumer: unexpected },
      workspace: { resolveWorkspace: unexpected, getWorkspaceContext: unexpected },
      provisioning: { resolveWorkspace: unexpected },
      capability: { resolveCapability: unexpected },
      authorization: { evaluate: unexpected },
      context: { getContextEnvelope: unexpected },
      license: { getLicense: unexpected },
      coreExecution: new CoreExecutionAdapter({
        executeCore: async (input) => {
          events.push('core-client')
          coreInput = input
          if (options.coreFailure) throw new Error('simulated core failure')
          return { result: 'simulated' }
        },
      }, consumeAdmittedCoreExecution),
    },
  }
  const createEnvelope = () => {
    events.push('context-factory')
    factoryCalls += 1
    return envelope
  }
  const admission = options.rejectAdmission
    ? new AdmissionService(createEnvelope, { evaluate: () => ({ status: 'rejected', reason: 'test rejection' }) })
    : new AdmissionService(createEnvelope)
  if (options.transformAuthorityContext || options.copyAuthorityResult || options.replayAuthorityResult) {
    const orchestrator = new AuthorityOrchestrator(authorities, { validate: async () => principal }, dependencies.evidence)
    let previous
    dependencies.authorityOrchestrator = {
      execute: async (input) => {
        if (options.replayAuthorityResult && previous) return previous
        const result = await orchestrator.execute(input)
        if (result.status === 'resolved' && options.transformAuthorityContext) {
          result.context.globalIdentityResolution = options.transformAuthorityContext(result.context).globalIdentityResolution
        }
        previous = result
        if (options.copyAuthorityResult) return { ...result }
        return result
      },
    }
  }
  const admit = admission.admitContext.bind(admission)
  t.mock.method(admission, 'admitContext', (input) => {
    events.push('admission')
    admittedOperation = input.operation
    inputs.admission = input
    return admit(input)
  })
  const persistence = options.persistence?.(events)
  const createEntry = options.withoutPersistence
    ? require('../../runtime-application/dist/index.js').createRuntimeConsumerEntry
    : createRuntimeConsumerEntry
  const entry = createEntry(dependencies, admission, { validate: async () => principal }, persistence)
  const app = createRuntimeApplication(dependencies)
  const adapter = new RuntimeUniversalAdapter({
    initialize: async () => {},
    getMetadata: () => ({ consumerId: 'caller', type: 'test', version: '1', status: 'connected' }),
    getCapabilities: () => [],
    getStatus: () => 'connected',
  }, entry)
  await adapter.initialize()
  app.initialize()
  t.after(() => { adapter.shutdown(); app.shutdown() })
  return {
    adapter, app, admission, events, inputs, envelope,
    factoryCalls: () => factoryCalls,
    admittedOperation: () => admittedOperation,
    coreInput: () => coreInput,
  }
}

function unavailable(error) {
  return error instanceof ConsumerTrustValidationError && error.code === 'unavailable'
}

function instrumentPersistence(events, records, failAt) {
  const { InMemoryRuntimePersistence } = require('../dist/persistence/InMemoryRuntimePersistence.js')
  const { RuntimePersistencePortAdapter } = require('../dist/persistence/RuntimePersistencePortAdapter.js')
  const adapter = new RuntimePersistencePortAdapter(new InMemoryRuntimePersistence())
  const port = {}
  for (const method of ['createExecution', 'recordTransition', 'storeEvidenceReference', 'appendAudit']) {
    port[method] = async (record) => {
      const step = method === 'recordTransition' ? record.toState : method
      if (step === failAt) throw new Error('simulated persistence failure')
      await adapter[method](record)
      records.push({ method, record })
      events.push(`persist:${step}`)
    }
  }
  return port
}

test('persistence records transitions and verifier references after admission and before dispatch', async (t) => {
  const records = []
  const h = await harness(t, { persistence: (events) => instrumentPersistence(events, records) })
  const dispatch = RuntimeExecutionDispatcher.prototype.dispatch
  t.mock.method(RuntimeExecutionDispatcher.prototype, 'dispatch', function (input) {
    h.events.push('dispatcher')
    return dispatch.call(this, input)
  })
  const input = request()
  input.operation.request.payload.solicitud.cuerpo = { evidenceId: 'consumer-forgery' }
  await h.adapter.execute(input)

  const events = h.events
  assert.ok(events.indexOf('admission') < events.indexOf('persist:createExecution'))
  assert.ok(events.indexOf('persist:createExecution') < events.indexOf('persist:UNTRUSTED_CONTEXT_RECEIVED'))
  assert.ok(events.indexOf('evidence') < events.indexOf('persist:appendAudit'))
  assert.ok(events.indexOf('admission') < events.indexOf('persist:UNTRUSTED_CONTEXT_RECEIVED'))
  assert.ok(events.indexOf('admission') < events.indexOf('persist:AUTHORITIES_RESOLVED'))
  assert.ok(events.indexOf('persist:ADMISSION_VALIDATED') < events.indexOf('persist:EXECUTION_ALLOWED'))
  assert.ok(events.indexOf('persist:EXECUTION_ALLOWED') < events.indexOf('dispatcher'))
  assert.ok(events.indexOf('persist:CORE_EXECUTION_REQUESTED') < events.indexOf('core-client'))
  assert.equal(records[0].method, 'createExecution')
  assert.equal(records[0].record.state, 'REQUEST_RECEIVED')
  assert.equal(records[0].record.consumerReference, principal.consumerId)
  const references = records.filter(({ method }) => method === 'storeEvidenceReference')
  assert.equal(references.length, 5)
  assert.deepEqual(references.map(({ record }) => record.externalReference),
    ['session', 'identity', 'license', 'capability', 'workspace'])
  for (const { record } of references) {
    assert.equal(record.providerReference, 'test-double')
    assert.equal(record.verificationStatus, 'unverified')
    assert.equal('evidence' in record, false)
    assert.notEqual(record.externalReference, 'consumer-forgery')
    assert.ok(events.indexOf('persist:storeEvidenceReference') < events.indexOf('persist:AUTHORITIES_RESOLVED'))
  }
})

test('missing or failing persistence blocks the official flow', async (t) => {
  await t.test('unconfigured', async (t) => {
    const h = await harness(t, { withoutPersistence: true })
    await assert.rejects(h.adapter.execute(request()), unavailable)
    assert.ok(h.events.includes('admission'))
    assert.equal(h.events.includes('core-client'), false)
  })
  for (const failAt of [
    'createExecution', 'appendAudit', 'UNTRUSTED_CONTEXT_RECEIVED', 'storeEvidenceReference',
    'AUTHORITIES_RESOLVED', 'ADMISSION_VALIDATED', 'EXECUTION_ALLOWED', 'CORE_EXECUTION_REQUESTED',
  ]) {
    await t.test(failAt, async (t) => {
      const records = []
      const h = await harness(t, {
        persistence: (events) => instrumentPersistence(events, records, failAt),
      })
      await assert.rejects(h.adapter.execute(request()), unavailable)
      assert.equal(h.events.includes('core-client'), false)
      assert.ok(h.events.includes('admission'))
    })
  }
})

test('rejected admission or an invalid envelope never writes persistence', async (t) => {
  for (const options of [
    { rejectAdmission: true },
    { envelope: { systemContext: { identity: {} } } },
    { unavailableAuthority: 'identity' },
  ]) {
    const records = []
    const h = await harness(t, {
      ...options,
      persistence: (events) => instrumentPersistence(events, records),
    })
    if (options.unavailableAuthority) {
      await assert.rejects(h.adapter.execute(request()), unavailable)
    } else {
      const result = await h.adapter.execute(request())
      assert.equal(result.response.success, false)
    }
    assert.deepEqual(records, [])
    assert.equal(h.events.includes('core-client'), false)
  }
})

test('consumer requests cannot supply a persistence dependency', async (t) => {
  const records = []
  const h = await harness(t, { persistence: (events) => instrumentPersistence(events, records) })
  const input = { ...request(), persistence: { createExecution: async () => {} } }
  await assert.rejects(h.adapter.execute(input), TypeError)
  assert.deepEqual(records, [])
})

test('a failed transition leaves the previous in-memory state', async () => {
  const { RuntimeStateMachine } = require('../../runtime-application/dist/orchestration/RuntimeStateMachine.js')
  let fail = true
  const attempted = []
  const state = new RuntimeStateMachine(async (from, to) => {
    attempted.push([from, to])
    if (fail) throw new Error('persistence unavailable')
  })
  await assert.rejects(state.receiveContext({}), /persistence unavailable/)
  fail = false
  await state.receiveContext({})
  assert.deepEqual(attempted, [
    ['REQUEST_RECEIVED', 'UNTRUSTED_CONTEXT_RECEIVED'],
    ['REQUEST_RECEIVED', 'UNTRUSTED_CONTEXT_RECEIVED'],
  ])
})

test('complete simulated transition executes in order and cannot replay its admitted operation', async (t) => {
  const h = await harness(t)
  const validate = binding.validateCapabilityBinding
  t.mock.method(binding, 'validateCapabilityBinding', (...args) => {
    h.events.push('binding')
    return validate(...args)
  })
  const dispatch = RuntimeExecutionDispatcher.prototype.dispatch
  t.mock.method(RuntimeExecutionDispatcher.prototype, 'dispatch', function (input) {
    h.events.push('dispatcher')
    assert.strictEqual(input.contextEnvelope, h.envelope)
    return dispatch.call(this, input)
  })
  const appExecute = RuntimeApplication.prototype.execute
  t.mock.method(RuntimeApplication.prototype, 'execute', function (operation) {
    h.events.push('application')
    return appExecute.call(this, operation)
  })
  const orchestrate = RuntimeOrchestrator.prototype.execute
  t.mock.method(RuntimeOrchestrator.prototype, 'execute', function (operation) {
    h.events.push('orchestrator')
    return orchestrate.call(this, operation)
  })

  const result = await h.adapter.execute(request())
  assert.equal(result.response.kind, 'core-execution')
  assert.deepEqual(h.events, [
    'evidence', 'consumerTrust', 'session', 'identity', 'license', 'capability', 'workspace',
    'binding', 'admission', 'context-factory', 'dispatcher', 'application', 'orchestrator', 'core-client',
  ])
  assert.deepEqual(h.inputs.provider, { requestId: 'request' })
  assert.equal(h.inputs.identity.consumerIdentityReference, 'identity')
  assert.strictEqual(h.inputs.identity.evidence, evidence.identityEvidence)
  assert.equal(h.inputs.capability.capabilityId, 'capability')
  assert.equal(h.inputs.workspace.workspaceId, 'workspace')
  assert.strictEqual(h.inputs.admission.authorityExecutionContext.globalIdentityResolution, identity)
  assert.equal(h.coreInput().referencia_consumidor, principal.consumerId)
  assert.equal(h.coreInput().referencia_identidad, identity.globalIdentityReference)
  assert.throws(() => h.app.execute(h.admittedOperation()), unavailable)
})

test('consumer-supplied evidence and admission claims stop at an unavailable provider', async (t) => {
  const h = await harness(t, { provider: new UnavailableCoreEvidenceProvider() })
  const input = request()
  await assert.rejects(h.adapter.execute(input), unavailable)
  assert.throws(() => h.app.execute(input.operation), unavailable)
  assert.deepEqual(h.events, ['evidence'])
  assert.equal(h.factoryCalls(), 0)
})

for (const [field, stoppedAt] of [
  ['sessionEvidence', 'session'],
  ['identityEvidence', 'identity'],
  ['licenseEvidence', 'license'],
  ['capabilityEvidence', 'capability'],
  ['workspaceEvidence', 'workspace'],
]) {
  test(`missing ${field} stops before ${stoppedAt}, admission and Core`, async (t) => {
    const partial = { ...evidence }
    delete partial[field]
    const h = await harness(t, { provider: { getEvidence: async () => ({ status: 'available', evidence: partial }) } })
    await assert.rejects(h.adapter.execute(request()), unavailable)
    assert.equal(h.events.includes(stoppedAt), false)
    assert.equal(h.events.includes('admission'), false)
    assert.equal(h.events.includes('core-client'), false)
    assert.equal(h.factoryCalls(), 0)
  })
}

test('unavailable Authority and incomplete resolutions do not create an admitted context', async (t) => {
  const h = await harness(t, { unavailableAuthority: 'workspace' })
  await assert.rejects(h.adapter.execute(request()), unavailable)
  assert.equal(h.events.at(-1), 'workspace')
  assert.equal(h.events.includes('admission'), false)

  const result = await h.admission.admitContext({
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
  assert.equal(h.factoryCalls(), 0)
  assert.equal(h.events.includes('core-client'), false)
})

test('existing composed Authorities remain unavailable even with simulated evidence', async (t) => {
  const h = await harness(t, { realAuthorities: true })
  await assert.rejects(h.adapter.execute(request()), unavailable)
  assert.deepEqual(h.events, ['evidence', 'consumerTrust'])
  assert.equal(h.factoryCalls(), 0)
})

test('an incomplete envelope from a privileged factory does not execute', async (t) => {
  const h = await harness(t, { envelope: { systemContext: {} } })
  const result = await h.adapter.execute(request())
  assert.equal(result.response.success, false)
  assert.match(result.response.error, /incomplete/)
  assert.equal(h.factoryCalls(), 1)
  assert.equal(h.events.includes('core-client'), false)
})

test('missing verifier fails closed after Authorities and before Admission', async (t) => {
  const h = await harness(t, { withoutVerifier: true })
  await assert.rejects(h.adapter.execute(request()), (error) =>
    unavailable(error) && error.message === 'provider_not_configured')
  assert.equal(h.events.at(-1), 'workspace')
  assert.equal(h.events.includes('admission'), false)
  assert.equal(h.events.includes('core-client'), false)
})

test('copied or replayed Authority results cannot supply an evidence receipt', async (t) => {
  await t.test('copy', async (t) => {
    const h = await harness(t, { copyAuthorityResult: true })
    await assert.rejects(h.adapter.execute(request()), (error) =>
      unavailable(error) && error.message === 'Verified Authority evidence is unavailable')
    assert.equal(h.events.includes('admission'), false)
    assert.equal(h.events.includes('core-client'), false)
  })
  await t.test('replay', async (t) => {
    const h = await harness(t, { replayAuthorityResult: true })
    await h.adapter.execute(request())
    await assert.rejects(h.adapter.execute(request()), (error) =>
      unavailable(error) && error.message === 'Verified Authority evidence is unavailable')
    assert.equal(h.events.filter((event) => event === 'admission').length, 1)
    assert.equal(h.events.filter((event) => event === 'core-client').length, 1)
  })
})

test('a verification result for a different reference is rejected before Admission', async (t) => {
  const h = await harness(t, { verifier: { verify: async () => ({
    status: 'verified', verified: true, providerId: 'test-double', evidenceId: 'evidence',
    reference: 'different-reference', issuedAt: '2026-01-01T00:00:00.000Z',
  }) } })
  await assert.rejects(h.adapter.execute(request()), (error) =>
    error instanceof ConsumerTrustValidationError
    && error.code === 'rejected' && error.message === 'invalid_verification_result')
  assert.equal(h.events.includes('admission'), false)
  assert.equal(h.events.includes('core-client'), false)
})

test('a verifier double rejects a manipulated identity even when Authorities resolve it', async (t) => {
  const seen = []
  const verifier = {
    verify: async (input) => {
      seen.push(input)
      if (input.domain === 'identity' && input.reference !== 'identity') {
        return { status: 'rejected', verified: false, reason: 'identity_reference_mismatch' }
      }
      return require('./fixtures/core-evidence.cjs').testVerifier.verify(input)
    },
  }
  const h = await harness(t, { verifier })
  const input = request()
  input.identityReference = 'forged-identity'
  await assert.rejects(h.adapter.execute(input), (error) =>
    error instanceof ConsumerTrustValidationError
    && error.code === 'rejected' && error.message === 'identity_reference_mismatch')
  assert.strictEqual(seen.find((item) => item.domain === 'identity').evidence, evidence.identityEvidence)
  assert.equal(h.events.includes('admission'), false)
  assert.equal(h.events.includes('core-client'), false)
})

test('a failed verifier closes the pipeline', async (t) => {
  const h = await harness(t, { verifier: { verify: async () => { throw new Error('test failure') } } })
  await assert.rejects(h.adapter.execute(request()), (error) =>
    unavailable(error) && error.message === 'evidence_verifier_failed')
  assert.equal(h.events.includes('admission'), false)
  assert.equal(h.events.includes('core-client'), false)
})

test('the internal state machine rejects skipped and repeated transitions', async () => {
  const { RuntimeStateMachine } = require('../../runtime-application/dist/orchestration/RuntimeStateMachine.js')
  const state = new RuntimeStateMachine()
  await assert.rejects(state.validateAdmission({ status: 'admitted' }))
  await state.receiveContext({})
  await assert.rejects(state.receiveContext({}))
})

test('envelope validation rejects inconsistent consumer and identity resolutions', () => {
  const { ContextEnvelopeValidator } = require('../../runtime-application/dist/validation/ContextEnvelopeValidator.js')
  const validator = new ContextEnvelopeValidator()
  const envelope = { systemContext: { identity: {}, organization: {}, workspace: {}, license: {} } }
  const context = { consumerPrincipal: principal, globalIdentityResolution: identity }
  assert.deepEqual(validator.validate(envelope, principal.consumerId, context), { valid: true })
  const inconsistent = { ...context, globalIdentityResolution: { ...identity, consumerId: 'other' } }
  assert.equal(validator.validate(envelope, principal.consumerId, inconsistent).valid, false)
  assert.equal(validator.validate(envelope, 'other', context).valid, false)
})

test('an inconsistent authority identity cannot reach runtime after admission', async (t) => {
  const h = await harness(t, {
    transformAuthorityContext: (context) => ({
      ...context,
      globalIdentityResolution: { ...context.globalIdentityResolution, consumerId: 'other' },
    }),
  })
  const result = await h.adapter.execute(request())
  assert.equal(result.response.success, false)
  assert.match(result.response.error, /identity is inconsistent/)
  assert.equal(h.events.includes('admission'), true)
  assert.equal(h.events.includes('core-client'), false)
})

test('a negative Authority decision and rejected Admission both stop execution', async (t) => {
  await t.test('Authority rejection', async (t) => {
    const h = await harness(t, { rejectWorkspace: true })
    await assert.rejects(h.adapter.execute(request()), (error) =>
      error instanceof ConsumerTrustValidationError && error.code === 'rejected')
    assert.equal(h.events.at(-1), 'workspace')
    assert.equal(h.factoryCalls(), 0)
    assert.equal(h.events.includes('core-client'), false)
  })
  await t.test('Admission rejection', async (t) => {
    const h = await harness(t, { rejectAdmission: true })
    const result = await h.adapter.execute(request())
    assert.equal(result.response.success, false)
    assert.equal(result.response.error, 'test rejection')
    assert.equal(h.events.at(-1), 'admission')
    assert.equal(h.factoryCalls(), 0)
    assert.equal(h.events.includes('core-client'), false)
    assert.throws(() => h.app.execute(h.admittedOperation()), unavailable)
  })
})

test('a simulated Core failure propagates and does not leave a reusable execution signal', async (t) => {
  const h = await harness(t, { coreFailure: true })
  await assert.rejects(h.adapter.execute(request()), /simulated core failure/)
  assert.equal(h.events.at(-1), 'core-client')
  assert.throws(() => h.app.execute(h.admittedOperation()), unavailable)
  assert.throws(() => h.app.orchestrator.execute(h.admittedOperation()), unavailable)
  assert.throws(() => new CoreExecutionAdapter({
    executeCore: async () => { throw new Error('unexpected replay') },
  }, consumeAdmittedCoreExecution).execute(h.coreInput()), /Core execution was not admitted/)
})

test('permissive Authority and verifier doubles do not prove authenticity of opaque values', async (t) => {
  const unverified = {
    sessionEvidence: 'unverified-session',
    identityEvidence: 'unverified-identity',
    licenseEvidence: 'unverified-license',
    capabilityEvidence: 'unverified-capability',
    workspaceEvidence: 'unverified-workspace',
  }
  const h = await harness(t, { provider: { getEvidence: async () => ({ status: 'available', evidence: unverified }) } })
  const result = await h.adapter.execute(request())
  assert.equal(h.inputs.identity.evidence, 'unverified-identity')
  assert.equal(result.response.kind, 'core-execution')
  assert.equal(h.events.at(-1), 'core-client')
})
