const assert = require('node:assert/strict')
const { test } = require('node:test')
const { createRuntimeConsumerEntry } = require('./fixtures/runtime-persistence.cjs')

const {
  ConsumerTrustValidationError,
} = require('../../runtime-application/dist/index.js')
const { AdmissionService, RuntimeEvidenceAdapter } = require('../dist/index.js')
const { evidence } = require('./fixtures/core-evidence.cjs')

const capabilityId = 'business.invoice.create'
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
const license = { licenseId: 'license', active: true, state: 'active' }
const capability = { capabilityId, enabled: true }
const workspace = {
  resolved: true,
  session,
  globalIdentityReference: identity.globalIdentityReference,
  workspace: { workspaceId: 'workspace', resolved: true },
  license,
  capability,
  authorization: { decision: 'allowed' },
}

function request(operationCapability = capabilityId, action = 'create') {
  return {
    requestId: 'consumer-request',
    consumerId: 'consumer-reference',
    principalReference: 'session',
    credentialReference: 'credential',
    integrationMetadata: { integrationVersion: 'test' },
    initialContext: {
      licenseId: 'license',
      workspaceId: 'workspace',
      requestedCapabilityIds: [capabilityId],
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
          accion: action,
          capacidad: operationCapability,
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
        if (name === 'capability' && options.capabilityResult !== undefined) {
          return options.capabilityResult
        }
        return { status: 'resolved', resolution }
      },
    }
  }

  const admission = new AdmissionService(() => ({
    systemContext: { identity: {}, organization: {}, workspace: {}, license: {} },
  }))
  const admit = admission.admitContext.bind(admission)
  t.mock.method(admission, 'admitContext', async (input) => {
    events.push('admission')
    return admit(input)
  })

  const unexpected = async () => { throw new Error('unexpected adapter invocation') }
  const dependencies = {
    authorities,
    adapters: {
      consumerRegistry: { getConsumer: unexpected },
      workspace: { resolveWorkspace: unexpected, getWorkspaceContext: unexpected },
      provisioning: { resolveWorkspace: unexpected },
      capability: { resolveCapability: unexpected },
      authorization: { evaluate: unexpected },
      context: { getContextEnvelope: () => { throw new Error('unexpected context lookup') } },
      license: { getLicense: unexpected },
      coreExecution: { execute: async () => {
        events.push('runtime')
        return { result: 'simulated' }
      } },
    },
  }
  if (!options.noEvidence) {
    dependencies.evidence = {
      provider: { getEvidence: async () => {
        events.push('provider')
        return { status: 'available', evidence }
      } },
      adapter: new RuntimeEvidenceAdapter(),
      verifier: require('./fixtures/core-evidence.cjs').testVerifier,
    }
  }
  if (options.orchestrator) dependencies.authorityOrchestrator = options.orchestrator

  const entry = createRuntimeConsumerEntry(
    dependencies,
    admission,
    { validate: async () => principal },
  )
  entry.initialize()
  t.after(() => entry.shutdown())
  return { entry, events }
}

function failsWith(code, message) {
  return (error) => error instanceof ConsumerTrustValidationError
    && error.code === code
    && (message === undefined || error.message === message)
}

test('matching authority capability reaches admission and simulated runtime', async (t) => {
  const harness = createHarness(t)
  const result = await harness.entry.execute(request())
  assert.equal(result.response.kind, 'core-execution')
  assert.deepEqual(harness.events, [
    'provider', 'consumerTrust', 'session', 'identity', 'license', 'capability',
    'workspace', 'admission', 'runtime',
  ])
})

test('different operation capability is rejected before admission', async (t) => {
  const harness = createHarness(t)
  await assert.rejects(
    harness.entry.execute(request('business.invoice.delete')),
    failsWith('rejected', 'operation_capability_mismatch'),
  )
  assert.equal(harness.events.includes('workspace'), true)
  assert.equal(harness.events.includes('admission'), false)
  assert.equal(harness.events.includes('runtime'), false)
})

test('unavailable capability authority stops before admission', async (t) => {
  const harness = createHarness(t, {
    capabilityResult: { status: 'unavailable', reason: 'authority-unavailable' },
  })
  await assert.rejects(harness.entry.execute(request()), failsWith('unavailable'))
  assert.equal(harness.events.includes('capability'), true)
  assert.equal(harness.events.includes('workspace'), false)
  assert.equal(harness.events.includes('admission'), false)
  assert.equal(harness.events.includes('runtime'), false)
})

test('action does not affect a matching capability binding', async (t) => {
  const harness = createHarness(t)
  await harness.entry.execute(request(capabilityId, 'execute'))
  assert.equal(harness.events.includes('admission'), true)
  assert.equal(harness.events.includes('runtime'), true)
})

test('consumer capabilities cannot replace authority resolution or missing evidence', async (t) => {
  const forged = request('business.invoice.delete')
  forged.operation.request.payload.capabilities = ['business.invoice.delete']
  forged.initialContext.metadata = { capabilityResolutions: [
    { capabilityId: 'business.invoice.delete', enabled: true },
  ] }

  await t.test('forged values do not match authority result', async (subtest) => {
    const harness = createHarness(subtest)
    await assert.rejects(
      harness.entry.execute(forged),
      failsWith('rejected', 'operation_capability_mismatch'),
    )
    assert.equal(harness.events.includes('admission'), false)
    assert.equal(harness.events.includes('runtime'), false)
  })
  await t.test('no evidence provider is unavailable', async (subtest) => {
    const harness = createHarness(subtest, { noEvidence: true })
    await assert.rejects(harness.entry.execute(forged), failsWith('unavailable'))
    assert.deepEqual(harness.events, [])
  })
})

test('missing or incomplete authority capability and operation capability fail closed', async (t) => {
  await t.test('missing authority context', async (subtest) => {
    const harness = createHarness(subtest, {
      orchestrator: { execute: async () => ({
        status: 'resolved',
        context: { consumerPrincipal: principal },
      }) },
    })
    await assert.rejects(
      harness.entry.execute(request()),
      failsWith('unavailable', 'Verified Authority evidence is unavailable'),
    )
    assert.deepEqual(harness.events, [])
  })
  await t.test('incomplete authority result', async (subtest) => {
    const harness = createHarness(subtest, {
      capabilityResult: { status: 'resolved', resolution: { enabled: true } },
    })
    await assert.rejects(
      harness.entry.execute(request()),
      failsWith('unavailable', 'Capability Authority returned an incomplete resolution'),
    )
    assert.equal(harness.events.includes('workspace'), false)
    assert.equal(harness.events.includes('admission'), false)
    assert.equal(harness.events.includes('runtime'), false)
  })
  await t.test('null authority result', async (subtest) => {
    const harness = createHarness(subtest, {
      capabilityResult: { status: 'resolved', resolution: null },
    })
    await assert.rejects(
      harness.entry.execute(request()),
      failsWith('unavailable', 'Capability Authority returned an incomplete resolution'),
    )
    assert.equal(harness.events.includes('admission'), false)
    assert.equal(harness.events.includes('runtime'), false)
  })
  await t.test('missing operation capability', async (subtest) => {
    const harness = createHarness(subtest)
    await assert.rejects(
      harness.entry.execute(request(null)),
      failsWith('unavailable', 'operation_capability_unavailable'),
    )
    assert.equal(harness.events.includes('admission'), false)
    assert.equal(harness.events.includes('runtime'), false)
  })
})
