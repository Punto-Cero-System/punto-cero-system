const assert = require('node:assert/strict')
const http = require('node:http')
const { test } = require('node:test')

const runtime = require('../dist/main.js')
const { UnavailableConsumerTrustValidator } = require('../dist/adapters/UnavailableConsumerTrustValidator.js')
const { CoreClientImpl } = require('punto-cero-core-client')
const { RuntimeUniversalAdapter } = require('punto-cero-universal-adapter')
const {
  AdmissionService,
  CoreExecutionAdapter,
  RuntimeEvidenceAdapter,
  UnavailableCoreEvidenceProvider,
} = require('punto-cero-runtime-infrastructure')
const { consumeAdmittedCoreExecution } = require('punto-cero-runtime-application')
const { createRuntimeConsumerEntry } = require('../../../packages/runtime-infrastructure/test/fixtures/runtime-persistence.cjs')
const entryFactory = require('../../../packages/runtime-application/dist/composition/createRuntimeConsumerEntry.js')
const authorityFactory = require('../../../packages/runtime-infrastructure/dist/composition/createAuthorities.js')
const { evidence } = require('../../../packages/runtime-infrastructure/test/fixtures/core-evidence.cjs')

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

function consumerRequest() {
  return {
    requestId: 'transport-request',
    consumerId: 'declared-consumer',
    principalReference: 'requested-session',
    credentialReference: 'requested-credential',
    identityReference: 'verified-identity',
    contextReference: 'requested-context',
    integrationMetadata: { integrationVersion: '1', source: 'test', correlationReference: 'trace' },
    initialContext: {
      identityId: 'declared-identity',
      workspaceId: 'requested-workspace',
      licenseId: 'requested-license',
      requestedCapabilityIds: ['requested-capability'],
      metadata: { descriptive: true },
    },
    operation: {
      kind: 'core-execution',
      request: {
        requestId: 'operation-request',
        consumerId: 'different-declared-consumer',
        timestamp: '2026-01-01T00:00:00.000Z',
        payload: {
          solicitud: { cuerpo: {}, referencia: null },
          referencia_consumidor: 'declared-consumer',
          referencia_identidad: 'declared-identity',
          accion: 'test.action',
          capacidad: 'requested-capability',
          destinatario: null,
        },
      },
    },
  }
}

function simulatedAuthorities(calls) {
  const resolved = (name, value) => async (input) => {
    calls.push({ name, input })
    if (name === 'identity' && input.consumerIdentityReference === 'forged-identity') {
      return { status: 'unavailable', reason: 'authority-unavailable' }
    }
    return { status: 'resolved', resolution: value }
  }
  return {
    consumerTrust: { validate: resolved('consumerTrust', principal) },
    session: { validate: resolved('session', session) },
    identity: { resolve: resolved('identity', identity) },
    license: { resolve: resolved('license', license) },
    capability: { resolve: resolved('capability', capability) },
    workspace: { resolve: resolved('workspace', workspace) },
  }
}

function post(port, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body)
    const req = http.request({
      host: '127.0.0.1',
      port,
      method: 'POST',
      path: '/runtime/execute',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) },
    }, (res) => {
      let response = ''
      res.setEncoding('utf8')
      res.on('data', (chunk) => { response += chunk })
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(response) }))
    })
    req.on('error', reject)
    req.end(data)
  })
}

test('HTTP discards initial context and fails closed before admission and Core', async (t) => {
  const calls = []
  const forwarded = []
  let providerAvailable = true
  let providerCalls = 0
  let admissionCalls = 0
  let coreCalls = 0
  let server
  const originalCreateServer = http.createServer
  const originalExecute = RuntimeUniversalAdapter.prototype.execute
  const originalAdmission = AdmissionService.prototype.admitContext

  t.mock.method(entryFactory, 'createRuntimeConsumerEntry', createRuntimeConsumerEntry)
  t.mock.method(http, 'createServer', (...args) => {
    server = originalCreateServer(...args)
    return server
  })
  t.mock.method(CoreClientImpl.prototype, 'initialize', async () => {})
  t.mock.method(CoreClientImpl.prototype, 'close', async () => {})
  t.mock.method(CoreClientImpl.prototype, 'executeCore', async () => {
    coreCalls += 1
    throw new Error('unexpected Core call')
  })
  t.mock.method(authorityFactory, 'createAuthorities', () => simulatedAuthorities(calls))
  t.mock.method(UnavailableConsumerTrustValidator.prototype, 'validate', async () => principal)
  t.mock.method(UnavailableCoreEvidenceProvider.prototype, 'getEvidence', async () => {
    providerCalls += 1
    return providerAvailable
      ? { status: 'available', evidence }
      : { status: 'unavailable', reason: 'authority-unavailable' }
  })
  t.mock.method(RuntimeUniversalAdapter.prototype, 'execute', function (input) {
    forwarded.push(structuredClone(input))
    return originalExecute.call(this, input)
  })
  t.mock.method(AdmissionService.prototype, 'admitContext', function (input) {
    admissionCalls += 1
    return originalAdmission.call(this, input)
  })

  const env = {
    CORE_HTTP_ENDPOINT: 'http://127.0.0.1:1',
    CORE_HTTP_VERSION: '1',
    CORE_HTTP_TIMEOUT: '3000',
    CORE_HTTP_ENVIRONMENT: 'test',
    CORE_HTTP_ALLOW_INSECURE_LOOPBACK: 'true',
  }
  const oldEnv = Object.fromEntries(Object.keys(env).map((key) => [key, process.env[key]]))
  Object.assign(process.env, env)
  t.after(() => {
    for (const [key, value] of Object.entries(oldEnv)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  })

  await runtime.start({ port: 0, host: '127.0.0.1' })
  t.after(() => runtime.stop())
  const port = server.address().port

  await t.test('forged HTTP identity is only an Authority request and is not authorized', async () => {
    const input = consumerRequest()
    input.identityReference = 'forged-identity'
    input.initialContext.identityId = 'forged-identity'
    const result = await post(port, input)
    assert.equal(result.status, 503)
    assert.deepEqual(forwarded.at(-1).initialContext, {})
    assert.equal(calls.find((call) => call.name === 'identity').input.consumerIdentityReference, 'forged-identity')
    assert.strictEqual(calls.find((call) => call.name === 'identity').input.evidence, evidence.identityEvidence)
    assert.equal(admissionCalls, 0)
    assert.equal(coreCalls, 0)
  })

  await t.test('forged HTTP capability cannot enable execution', async () => {
    calls.length = 0
    const input = consumerRequest()
    input.initialContext.requestedCapabilityIds = ['forged-capability']
    input.operation.request.payload.capacidad = 'forged-capability'
    const result = await post(port, input)
    assert.equal(result.status, 503)
    assert.deepEqual(forwarded.at(-1).initialContext, {})
    assert.equal(forwarded.at(-1).operation.request.payload.capacidad, 'forged-capability')
    assert.deepEqual(calls.map((call) => call.name), ['consumerTrust', 'session', 'identity'])
    assert.equal(admissionCalls, 0)
    assert.equal(coreCalls, 0)
  })

  await t.test('forged HTTP workspace does not create an authorized workspace', async () => {
    calls.length = 0
    const input = consumerRequest()
    input.initialContext.workspaceId = 'forged-workspace'
    const result = await post(port, input)
    assert.equal(result.status, 503)
    assert.deepEqual(forwarded.at(-1).initialContext, {})
    assert.deepEqual(forwarded.at(-1).integrationMetadata, input.integrationMetadata)
    assert.equal(forwarded.at(-1).contextReference, input.contextReference)
    assert.equal(forwarded.at(-1).operation.request.consumerId, input.consumerId)
    assert.equal(calls.some((call) => call.name === 'workspace'), false)
    assert.equal(admissionCalls, 0)
    assert.equal(coreCalls, 0)
  })

  await t.test('unavailable provider stops before any Authority', async () => {
    calls.length = 0
    providerAvailable = false
    const before = providerCalls
    const result = await post(port, consumerRequest())
    assert.equal(result.status, 503)
    assert.equal(providerCalls, before + 1)
    assert.deepEqual(calls, [])
    assert.equal(admissionCalls, 0)
    assert.equal(coreCalls, 0)
  })

  await t.test('HTTP payload claims cannot replace unavailable evidence or authorize execution', async () => {
    calls.length = 0
    const input = consumerRequest()
    input.operation.request.payload.solicitud.cuerpo = {
      evidence: { identityEvidence: 'forged' },
      authorityResolution: { resolved: true },
      admission: { status: 'admitted' },
    }
    const result = await post(port, input)
    assert.equal(result.status, 503)
    assert.deepEqual(
      forwarded.at(-1).operation.request.payload.solicitud.cuerpo,
      input.operation.request.payload.solicitud.cuerpo,
    )
    assert.deepEqual(calls, [])
    assert.equal(admissionCalls, 0)
    assert.equal(coreCalls, 0)
  })
})

test('consumer references reach Authorities as requests alongside provider evidence', async (t) => {
  const calls = []
  let admissionInput
  let coreCalls = 0
  const unexpected = async () => { throw new Error('unexpected service call') }
  const admission = new AdmissionService(() => ({
    systemContext: { identity: {}, organization: {}, workspace: {}, license: {} },
  }))
  const admit = admission.admitContext.bind(admission)
  t.mock.method(admission, 'admitContext', (input) => {
    admissionInput = input
    return admit(input)
  })
  const entry = createRuntimeConsumerEntry({
    authorities: simulatedAuthorities(calls),
    evidence: {
      provider: { getEvidence: async () => ({ status: 'available', evidence }) },
      adapter: new RuntimeEvidenceAdapter(),
      verifier: require('../../../packages/runtime-infrastructure/test/fixtures/core-evidence.cjs').testVerifier,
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
        executeCore: async () => { coreCalls += 1; return { result: 'simulated' } },
      }, consumeAdmittedCoreExecution),
    },
  }, admission, { validate: async () => principal })
  const adapter = new RuntimeUniversalAdapter({
    initialize: async () => {},
    getMetadata: () => ({ consumerId: 'consumer', type: 'test', version: '1', status: 'connected' }),
    getCapabilities: () => [],
    getStatus: () => 'connected',
  }, entry)
  await adapter.initialize()
  t.after(() => adapter.shutdown())
  const result = await adapter.execute(consumerRequest())
  assert.equal(result.response.kind, 'core-execution')
  assert.equal(coreCalls, 1)
  const inputs = Object.fromEntries(calls.map(({ name, input }) => [name, input]))
  assert.equal(inputs.identity.consumerIdentityReference, 'verified-identity')
  assert.equal(inputs.license.licenseId, 'requested-license')
  assert.equal(inputs.capability.capabilityId, 'requested-capability')
  assert.equal(inputs.workspace.workspaceId, 'requested-workspace')
  assert.strictEqual(inputs.identity.evidence, evidence.identityEvidence)
  assert.strictEqual(inputs.license.evidence, evidence.licenseEvidence)
  assert.strictEqual(inputs.capability.evidence, evidence.capabilityEvidence)
  assert.strictEqual(inputs.workspace.evidence, evidence.workspaceEvidence)
  assert.deepEqual(admissionInput.authorityExecutionContext.globalIdentityResolution, identity)
  assert.deepEqual(admissionInput.authorityExecutionContext.capabilityResolutions, [capability])
  assert.deepEqual(admissionInput.authorityExecutionContext.workspaceLaunchResolution, workspace)
})
