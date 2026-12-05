const assert = require('node:assert/strict')
const { test } = require('node:test')

const { ContextService } = require('punto-cero-runtime-services')
const {
  CoreExecutionInfrastructureError,
} = require('punto-cero-runtime-infrastructure')
const { createRuntimeConsumerEntry } = require('../dist/index.js')
const {
  AsyncLocalRuntimeRequestContextCarrier,
} = require('../dist/context/AsyncLocalRuntimeRequestContextCarrier.js')

const systemContext = {
  identity: { identityId: 'base-identity' },
  organization: { tenantId: 'base-tenant' },
  workspace: { workspaceId: 'base-workspace' },
  license: { licenseId: 'base-license' },
}

function createDependencies(consumerRegistry, context, coreExecution) {
  return {
    adapters: {
      consumerRegistry,
      workspace: {
        resolveWorkspace: async (workspaceId) => ({
          workspaceId,
          resolved: true,
        }),
        getWorkspaceContext: async (workspaceId) => ({ workspaceId }),
      },
      provisioning: {
        resolveWorkspace: async (request) => ({
          workspaceId: request.workspaceId,
          resolved: true,
        }),
      },
      capability: {
        resolveCapability: async (capabilityId) => ({
          capabilityId,
          enabled: true,
        }),
      },
      authorization: {
        evaluate: async () => ({ decision: 'allowed' }),
      },
      coreExecution,
      context,
      license: {
        getLicense: async (licenseId) => ({
          licenseId,
          state: 'active',
          active: true,
        }),
      },
    },
  }
}

test('dispatches official Core execution and preserves its result object', async () => {
  const coreRequest = {
    solicitud: { cuerpo: { action: 'example' }, referencia: 'core-request' },
    referencia_consumidor: 'consumer-one',
    referencia_identidad: 'identity-one',
    accion: 'example.action',
    capacidad: 'example.capability',
    destinatario: null,
  }
  const coreResult = { referencia_ejecucion: 'core-request', decision: { outcome: 'authorized' } }
  let receivedRequest
  const entry = createRuntimeConsumerEntry(
    createDependencies(
      { getConsumer: async () => ({ resolved: true }) },
      new ContextService(systemContext),
      {
        execute: async (request) => {
          receivedRequest = request
          return coreResult
        },
      },
    ),
    {
      admitContext: async () => ({
        status: 'admitted',
        resolutions: [],
        contextEnvelope: { systemContext },
      }),
    },
  )
  entry.initialize()

  const response = await entry.execute({
    requestId: 'consumer-request',
    consumerId: 'consumer-one',
    initialContext: {},
    operation: {
      kind: 'core-execution',
      request: {
        requestId: 'runtime-request',
        consumerId: 'consumer-one',
        timestamp: new Date().toISOString(),
        payload: coreRequest,
      },
    },
  })

  assert.strictEqual(receivedRequest, coreRequest)
  assert.equal(response.response.kind, 'core-execution')
  assert.strictEqual(response.response.execution, coreResult)
})

test('reports missing Core execution wiring as an infrastructure error', async () => {
  const entry = createRuntimeConsumerEntry(
    createDependencies(
      { getConsumer: async () => ({ resolved: true }) },
      new ContextService(systemContext),
    ),
    {
      admitContext: async () => ({
        status: 'admitted',
        resolutions: [],
        contextEnvelope: { systemContext },
      }),
    },
  )
  entry.initialize()

  await assert.rejects(
    entry.execute({
      requestId: 'consumer-request',
      consumerId: 'consumer-one',
      initialContext: {},
      operation: {
        kind: 'core-execution',
        request: {
          requestId: 'runtime-request',
          consumerId: 'consumer-one',
          timestamp: new Date().toISOString(),
          payload: {},
        },
      },
    }),
    CoreExecutionInfrastructureError,
  )
})

function consumerContextRequest(consumerId) {
  return {
    requestId: `client-${consumerId}`,
    consumerId,
    initialContext: {},
    operation: {
      kind: 'consumer-context',
      request: {
        requestId: `client-${consumerId}`,
        consumerId,
        timestamp: new Date().toISOString(),
        payload: { consumerId },
      },
    },
  }
}

test('dispatches admitted requests with the original request envelope in async scope', async () => {
  const context = new ContextService(systemContext)
  const admittedEnvelopes = new Map()
  const entry = createRuntimeConsumerEntry(
    createDependencies({
      getConsumer: async (consumerId) => ({
        consumerId,
        status: 'active',
        resolved: true,
      }),
    }, context),
    {
      admitContext: async ({ consumerId }) => {
        const contextEnvelope = {
          systemContext: {
            ...systemContext,
            identity: { identityId: `identity-${consumerId}` },
          },
        }
        admittedEnvelopes.set(consumerId, contextEnvelope)
        return {
          status: 'admitted',
          resolutions: [],
          contextEnvelope,
        }
      },
    },
  )
  entry.initialize()

  const [first, second] = await Promise.all([
    entry.execute(consumerContextRequest('one')),
    entry.execute(consumerContextRequest('two')),
  ])

  assert.equal(first.response.success, true)
  assert.equal(second.response.success, true)
  assert.equal(
    first.response.data.context.systemContext.identity.identityId,
    'identity-one',
  )
  assert.equal(
    second.response.data.context.systemContext.identity.identityId,
    'identity-two',
  )
  assert.strictEqual(first.response.data.context, admittedEnvelopes.get('one'))
  assert.strictEqual(second.response.data.context, admittedEnvelopes.get('two'))
  assert.equal(first.requestId, 'client-one')
  assert.equal(second.requestId, 'client-two')
})

test('does not execute runtime operations when admission rejects', async () => {
  let consumerLookupCount = 0
  const entry = createRuntimeConsumerEntry(
    createDependencies({
      getConsumer: async (consumerId) => {
        consumerLookupCount += 1
        return { consumerId, status: 'active', resolved: true }
      },
    }, new ContextService(systemContext)),
    {
      admitContext: async () => ({
        status: 'rejected',
        reason: 'consumer is not admitted',
        resolutions: [],
      }),
    },
  )
  entry.initialize()

  const response = await entry.execute(consumerContextRequest('rejected'))

  assert.equal(response.response.success, false)
  assert.equal(response.response.error, 'consumer is not admitted')
  assert.equal(response.response.data, null)
  assert.equal(consumerLookupCount, 0)
})

test('routes context-resolution helpers through admission and dispatcher', async () => {
  const context = new ContextService(systemContext)
  const admittedEnvelope = {
    systemContext: {
      ...systemContext,
      identity: { identityId: 'admitted-identity' },
    },
  }
  const admittedOperations = []
  const entry = createRuntimeConsumerEntry(
    createDependencies({
      getConsumer: async (consumerId) => ({
        consumerId,
        status: 'active',
        resolved: true,
      }),
    }, context),
    {
      admitContext: async (request) => {
        admittedOperations.push(request.operation)
        return {
          status: 'admitted',
          resolutions: [],
          contextEnvelope: admittedEnvelope,
        }
      },
    },
  )
  entry.initialize()

  const response = await entry.resolveConsumerContext({
    requestId: 'helper-request',
    consumerId: 'helper-consumer',
    timestamp: new Date().toISOString(),
    payload: { consumerId: 'helper-consumer' },
  })

  assert.equal(response.success, true)
  assert.strictEqual(response.data.context, admittedEnvelope)
  assert.equal(admittedOperations.length, 1)
  assert.equal(admittedOperations[0].kind, 'consumer-context')
})

test('keeps carrier context through async settlement and clears it afterward', async () => {
  const carrier = new AsyncLocalRuntimeRequestContextCarrier()
  const requestContext = {
    requestId: 'carrier-request',
    contextEnvelope: { systemContext },
  }

  assert.equal(carrier.getCurrent(), undefined)

  const result = await carrier.run(requestContext, async () => {
    assert.strictEqual(carrier.getCurrent(), requestContext)
    await new Promise((resolve) => setImmediate(resolve))
    assert.strictEqual(carrier.getCurrent(), requestContext)
    return 'completed'
  })

  assert.equal(result, 'completed')
  assert.equal(carrier.getCurrent(), undefined)
})

test('rejects composition when no admission provider is configured', () => {
  assert.throws(
    () => createRuntimeConsumerEntry(
      createDependencies(
        { getConsumer: async () => { throw new Error('must not execute') } },
        new ContextService(systemContext),
      ),
    ),
    /requires Admission/,
  )
})
