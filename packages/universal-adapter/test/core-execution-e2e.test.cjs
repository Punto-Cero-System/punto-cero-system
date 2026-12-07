const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const path = require('node:path')
const { test } = require('node:test')

const fixture = require('../../core-client/test/fixtures/core-execution-result.json')
const { CoreClientImpl } = require('punto-cero-core-client')
const {
  CoreExecutionAdapter,
} = require('punto-cero-runtime-infrastructure')
const {
  AuthorityOrchestrator,
  consumeAdmittedCoreExecution,
} = require('punto-cero-runtime-application')
const { createRuntimeConsumerEntry } = require('../../runtime-infrastructure/test/fixtures/runtime-persistence.cjs')
const { RuntimeUniversalAdapter } = require('../dist/index.js')

const CORE_ROOT = process.env.PUNTO_CERO_CORE_ROOT
  || path.resolve(__dirname, '..', '..', '..', '..', 'punto-cero-system-core')

function waitForExit(child) {
  if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve()
  return new Promise((resolve) => child.once('exit', resolve))
}

async function startCoreRuntimeHost(t) {
  const env = {
    ...process.env,
    PYTHONDONTWRITEBYTECODE: '1',
    PYTHONPATH: [CORE_ROOT, path.join(CORE_ROOT, 'core')].join(path.delimiter),
    CORE_HTTP_ENABLE_INSECURE_LOOPBACK: '1',
    CORE_HTTP_HOST: '127.0.0.1',
    CORE_HTTP_PORT: '0',
  }
  const child = spawn('python', ['-u', '-m', 'core.http_host'], {
    cwd: CORE_ROOT,
    env,
    windowsHide: true,
  })
  let output = ''
  child.stdout.setEncoding('utf8')
  child.stderr.setEncoding('utf8')
  child.stdout.on('data', (chunk) => { output += chunk })
  child.stderr.on('data', (chunk) => { output += chunk })
  t.after(async () => {
    if (child.exitCode !== null || child.signalCode !== null) return
    const exited = waitForExit(child)
    child.kill()
    await exited
  })

  const port = await new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error(`CoreRuntime host startup timed out: ${output}`)),
      10000,
    )
    child.on('error', (error) => {
      clearTimeout(timeout)
      reject(error)
    })
    child.on('exit', (code) => {
      clearTimeout(timeout)
      reject(new Error(`CoreRuntime host exited during startup (${code}): ${output}`))
    })
    child.stdout.on('data', () => {
      const match = output.match(/Core local test host listening on 127\.0\.0\.1:(\d+)/)
      if (match) {
        clearTimeout(timeout)
        resolve(Number(match[1]))
      }
    })
  })

  return { port }
}

test('routes an L2 request through Universal Adapter and Runtime to CoreRuntime', async (t) => {
  const host = await startCoreRuntimeHost(t)
  const config = {
    endpoint: `http://127.0.0.1:${host.port}`,
    coreVersion: '1',
    timeout: 3000,
    transport: 'http',
    environment: 'test',
    allowInsecureLoopback: true,
    connectTimeout: 3000,
    responseTimeout: 3000,
  }
  const client = new CoreClientImpl('universal-adapter-e2e')
  await client.initialize(config)
  t.after(() => client.close())

  const systemContext = {
    identity: {},
    organization: {},
    workspace: {},
    license: {},
  }
  const CONSUMER_ID = fixture.request.referencia_consumidor
  const trustValidation = {
    validate: async () => ({
      consumerId: CONSUMER_ID,
      trustStatus: 'trusted',
      scopes: ['runtime.execute'],
      capabilities: [],
    }),
  }
  const authorities = {
    consumerTrust: {
      validate: async () => ({
        status: 'resolved',
        resolution: {
          consumerId: CONSUMER_ID,
          trustStatus: 'trusted',
          scopes: ['runtime.execute'],
          capabilities: ['fixture.capability'],
        },
      }),
    },
    session: {
      validate: async () => ({
        status: 'resolved',
        resolution: {
          valid: true,
          sessionReference: 'test-session',
          principalReference: 'test-principal-reference',
        },
      }),
    },
    identity: {
      resolve: async () => ({
        status: 'resolved',
        resolution: {
          resolved: true,
          consumerId: CONSUMER_ID,
          globalIdentityReference: 'global-identity-ref',
        },
      }),
    },
    license: {
      resolve: async () => ({
        status: 'resolved',
        resolution: { active: true, licenseId: 'test-license' },
      }),
    },
    capability: {
      resolve: async ({ capabilityId }) => ({
        status: 'resolved',
        resolution: { capabilityId, enabled: true },
      }),
    },
    workspace: {
      resolve: async () => ({
        status: 'resolved',
        resolution: {
          resolved: true,
          workspace: { workspaceId: 'test-workspace' },
        },
      }),
    },
  }
  const evidence = {
    provider: {
      getEvidence: async () => ({
        status: 'available',
        evidence: {
          sessionEvidence: { token: 'e2e' },
          identityEvidence: { token: 'e2e' },
          licenseEvidence: { token: 'e2e' },
          capabilityEvidence: { token: 'e2e' },
          workspaceEvidence: { token: 'e2e' },
        },
      }),
    },
    adapter: {
      adapt: (result) => ({
        status: 'available',
        inputs: {
          session: { evidence: result.evidence.sessionEvidence },
          identity: { evidence: result.evidence.identityEvidence },
          license: { evidence: result.evidence.licenseEvidence },
          capability: { evidence: result.evidence.capabilityEvidence },
          workspace: { evidence: result.evidence.workspaceEvidence },
        },
      }),
    },
    verifier: {
      verify: async (request) => ({
        status: 'verified',
        verified: true,
        providerId: 'e2e-test-provider',
        evidenceId: `evidence-${request.domain}`,
        reference: request.reference,
        issuedAt: new Date().toISOString(),
      }),
    },
  }
  const authorityOrchestrator = new AuthorityOrchestrator(
    authorities,
    trustValidation,
    evidence,
  )
  const runtimeEntry = createRuntimeConsumerEntry(
    {
      authorities,
      authorityOrchestrator,
      evidence,
      adapters: {
        consumerRegistry: { getConsumer: async () => ({ resolved: true }) },
        workspace: {
          resolveWorkspace: async () => ({ resolved: true }),
          getWorkspaceContext: async () => undefined,
        },
        provisioning: { resolveWorkspace: async () => ({ resolved: true }) },
        capability: { resolveCapability: async () => ({ enabled: true }) },
        authorization: { evaluate: async () => ({ decision: 'allowed' }) },
        coreExecution: new CoreExecutionAdapter(client, consumeAdmittedCoreExecution),
        context: {
          getContextEnvelope: async () => ({ systemContext }),
        },
        license: {
          getLicense: async () => ({ active: true }),
        },
      },
    },
    {
      admitContext: async () => ({
        status: 'admitted',
        resolutions: [],
        contextEnvelope: { systemContext },
      }),
    },
    trustValidation,
  )
  const l2Consumer = {
    initialize: async () => {},
    getMetadata: () => ({
      consumerId: fixture.request.referencia_consumidor,
      type: 'test',
      version: '1',
      status: 'connected',
    }),
    getCapabilities: () => [],
    getStatus: () => 'connected',
  }
  const universalAdapter = new RuntimeUniversalAdapter(l2Consumer, runtimeEntry)
  await universalAdapter.initialize()

  const response = await universalAdapter.execute({
    requestId: 'l2-request',
    consumerId: fixture.request.referencia_consumidor,
    integrationMetadata: { integrationVersion: '1.0' },
    initialContext: {
      licenseId: 'test-license',
      workspaceId: 'test-workspace',
    },
    principalReference: 'test-principal-reference',
    credentialReference: 'test-credential-reference',
    operation: {
      kind: 'core-execution',
      request: {
        requestId: 'runtime-request',
        consumerId: fixture.request.referencia_consumidor,
        timestamp: new Date().toISOString(),
        payload: fixture.request,
      },
    },
  })

  assert.equal(response.requestId, 'l2-request')
  assert.equal(response.consumerId, fixture.request.referencia_consumidor)
  assert.equal(response.response.kind, 'core-execution')
  assert.equal(
    response.response.execution.referencia_ejecucion,
    fixture.request.solicitud.referencia,
  )
  assert.equal(response.response.execution.admision.outcome, 'admitted')
  assert.equal(response.response.execution.detencion, 'consumer_registry')

  universalAdapter.shutdown()
  await assert.rejects(
    universalAdapter.execute({
      requestId: 'l2-request-after-shutdown',
      consumerId: fixture.request.referencia_consumidor,
      integrationMetadata: { integrationVersion: '1.0' },
      initialContext: {
        licenseId: 'test-license',
        workspaceId: 'test-workspace',
      },
      principalReference: 'test-principal-reference',
      credentialReference: 'test-credential-reference',
      operation: {
        kind: 'core-execution',
        request: {
          requestId: 'runtime-request-after-shutdown',
          consumerId: fixture.request.referencia_consumidor,
          timestamp: new Date().toISOString(),
          payload: fixture.request,
        },
      },
    }),
    /Runtime Application must be initialized/,
  )
})

test('shuts down Runtime if consumer adapter initialization fails', async () => {
  const lifecycle = []
  const initializationError = new Error('consumer initialization failed')
  const runtimeEntry = {
    initialize: () => lifecycle.push('runtime-initialize'),
    shutdown: () => lifecycle.push('runtime-shutdown'),
  }
  const consumerAdapter = {
    initialize: async () => {
      throw initializationError
    },
  }
  const universalAdapter = new RuntimeUniversalAdapter(consumerAdapter, runtimeEntry)

  await assert.rejects(
    universalAdapter.initialize(),
    (error) => error === initializationError,
  )
  assert.deepEqual(lifecycle, ['runtime-initialize', 'runtime-shutdown'])
})
