const assert = require('node:assert/strict')
const { test } = require('node:test')

const { ContextService } = require('punto-cero-runtime-services')
const {
  AuthorityOrchestrator,
  CoreExecutionInfrastructureError,
  ConsumerTrustValidationError,
} = require('../dist/index.js')
const { createRuntimeConsumerEntry } = require('./fixtures/runtime-persistence.cjs')
const {
  AsyncLocalRuntimeRequestContextCarrier,
} = require('../dist/context/AsyncLocalRuntimeRequestContextCarrier.js')
const systemContext = {
  identity: { identityId: 'base-identity' },
  organization: { tenantId: 'base-tenant' },
  workspace: { workspaceId: 'base-workspace' },
  license: { licenseId: 'base-license' },
}

const testEvidence = {
  verifier: { verify: async ({ reference, domain }) => ({
    status: 'verified', verified: true, providerId: 'test-double',
    evidenceId: domain, reference, issuedAt: '2026-01-01T00:00:00.000Z',
  }) },
  provider: { getEvidence: async () => ({
    status: 'available',
    evidence: {
      sessionEvidence: 'test-session',
      identityEvidence: 'test-identity',
      licenseEvidence: 'test-license',
      capabilityEvidence: 'test-capability',
      workspaceEvidence: 'test-workspace',
    },
  }) },
  adapter: { adapt: ({ evidence }) => ({
    status: 'available',
    inputs: {
      session: { evidence: evidence.sessionEvidence },
      identity: { evidence: evidence.identityEvidence },
      license: { evidence: evidence.licenseEvidence },
      capability: { evidence: evidence.capabilityEvidence },
      workspace: { evidence: evidence.workspaceEvidence },
    },
  }) },
}

const trustedConsumerValidator = {
  validate: async ({ credentialReference }) => ({
    consumerId: credentialReference?.replace(/^credential-/, '') ?? 'trusted-consumer',
    trustStatus: 'trusted',
    scopes: ['runtime.execute'],
    capabilities: [],
  }),
}

function createTrustedEntry(dependencies, admission, trustValidation = trustedConsumerValidator) {
  return createRuntimeConsumerEntry(dependencies, admission, trustValidation)
}

const unavailableAuthority = {
  status: 'unavailable',
  reason: 'authority-unavailable',
}

function createAuthorities(failAt, calls = [], resolutions = {}) {
  const result = (name, resolution) => {
    calls.push(name)
    if (name === failAt) {
      return Promise.resolve(unavailableAuthority)
    }

    resolutions[name] = resolution
    return Promise.resolve({ status: 'resolved', resolution })
  }

  return {
    consumerTrust: {
      validate: async ({ credentialReference }) => result('consumerTrust', {
        consumerId: credentialReference.replace(/^credential-/, ''),
        trustStatus: 'trusted',
        scopes: ['runtime.execute'],
        capabilities: [],
      }),
    },
    session: {
      validate: async ({ sessionReference }) => result('session', {
        valid: true,
        sessionReference,
        principalReference: 'validated-principal-reference',
        expiresAt: '2030-01-01T00:00:00.000Z',
      }),
    },
    identity: {
      resolve: async ({ consumerId, consumerIdentityReference }) => result('identity', {
        resolved: true,
        consumerId,
        consumerIdentityReference: consumerIdentityReference ?? 'resolved-principal-reference',
        globalIdentityReference: `global-${consumerId}`,
      }),
    },
    license: {
      resolve: async ({ licenseId }) => result('license', {
        licenseId: licenseId ?? 'resolved-license',
        state: 'active',
        active: true,
      }),
    },
    capability: {
      resolve: async ({ capabilityId }) => result('capability', {
        capabilityId: capabilityId ?? 'resolved-capability',
        enabled: true,
      }),
    },
    workspace: {
      resolve: async ({ workspaceId }) => result('workspace', {
        resolved: true,
        workspace: {
          workspaceId: workspaceId ?? 'resolved-workspace',
          resolved: true,
        },
      }),
    },
  }
}

function createDependencies(
  consumerRegistry,
  context,
  coreExecution,
  authorities = createAuthorities(),
) {
  return {
    authorities,
    evidence: testEvidence,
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
  const entry = createTrustedEntry(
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
    principalReference: 'consumer-principal-one',
    credentialReference: 'credential-consumer-one',
    identityReference: 'identity-one',
    contextReference: 'context-one',
    integrationMetadata: { integrationVersion: 'test' },
    initialContext: {
      workspaceId: 'workspace-one',
      licenseId: 'license-one',
      requestedCapabilityIds: ['example.capability'],
    },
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

  assert.deepEqual(receivedRequest, {
    ...coreRequest,
    referencia_consumidor: 'consumer-one',
    referencia_identidad: 'global-consumer-one',
  })
  assert.equal(response.response.kind, 'core-execution')
  assert.strictEqual(response.response.execution, coreResult)
})

test('reports missing Core execution wiring as an infrastructure error', async () => {
  const entry = createTrustedEntry(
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
      principalReference: 'consumer-principal-one',
      credentialReference: 'credential-consumer-one',
      integrationMetadata: { integrationVersion: 'test' },
      initialContext: {
        workspaceId: 'workspace-core',
        licenseId: 'license-core',
        requestedCapabilityIds: ['core.capability'],
      },
      operation: {
        kind: 'core-execution',
        request: {
          requestId: 'runtime-request',
          consumerId: 'consumer-one',
          timestamp: new Date().toISOString(),
          payload: { capacidad: 'core.capability' },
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
    principalReference: `principal-${consumerId}`,
    credentialReference: `credential-${consumerId}`,
    identityReference: `identity-${consumerId}`,
    contextReference: `context-${consumerId}`,
    integrationMetadata: {
      integrationVersion: 'test',
      correlationReference: `client-${consumerId}`,
    },
    initialContext: {
      workspaceId: `workspace-${consumerId}`,
      licenseId: `license-${consumerId}`,
      requestedCapabilityIds: [`capability-${consumerId}`],
    },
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
  const admittedRequests = new Map()
  const entry = createTrustedEntry(
    createDependencies({
      getConsumer: async (consumerId) => ({
        consumerId,
        status: 'active',
        resolved: true,
      }),
    }, context),
    {
      admitContext: async (request) => {
        const { consumerId } = request
        const contextEnvelope = {
          systemContext: {
            ...systemContext,
            identity: { identityId: `identity-${consumerId}` },
          },
        }
        admittedEnvelopes.set(consumerId, contextEnvelope)
        admittedRequests.set(consumerId, request)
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
  assert.equal(admittedRequests.get('one').principalReference, undefined)
  assert.equal(admittedRequests.get('one').identityReference, undefined)
  assert.equal(admittedRequests.get('one').contextReference, undefined)
  assert.equal(admittedRequests.get('one').consumerId, 'one')
  assert.deepEqual(admittedRequests.get('one').initialContext, {})
  assert.equal(admittedRequests.get('one').verifiedPrincipal.consumerId, 'one')
  const authorityContext = admittedRequests.get('one').authorityExecutionContext
  assert.equal(authorityContext.requestId, 'client-one')
  assert.equal(authorityContext.credentialReference, 'credential-one')
  assert.equal(authorityContext.consumerReference, 'one')
  assert.equal(authorityContext.principalReference, 'principal-one')
  assert.equal(authorityContext.sessionReference, 'principal-one')
  assert.equal(authorityContext.identityReference, 'identity-one')
  assert.equal(authorityContext.contextReference, 'context-one')
  assert.equal(authorityContext.correlationReference, 'client-one')
  assert.equal(authorityContext.runtimeRequest.kind, 'consumer-context')
  assert.equal(authorityContext.consumerPrincipal.consumerId, 'one')
  assert.equal(authorityContext.sessionValidation.valid, true)
  assert.equal(authorityContext.globalIdentityResolution.resolved, true)
  assert.equal(authorityContext.licenseResolution.active, true)
  assert.equal(authorityContext.capabilityResolutions[0].enabled, true)
  assert.equal(authorityContext.workspaceResolution.resolved, true)
  assert.equal(authorityContext.workspaceLaunchResolution.resolved, true)
  assert.equal(
    admittedRequests.get('one').integrationMetadata.integrationVersion,
    'test',
  )
  assert.strictEqual(first.response.data.context, admittedEnvelopes.get('one'))
  assert.strictEqual(second.response.data.context, admittedEnvelopes.get('two'))
  assert.equal(first.requestId, 'client-one')
  assert.equal(second.requestId, 'client-two')
})

test('rejects malformed or credential-bearing entry envelopes before admission', async () => {
  let admissionCount = 0
  const entry = createTrustedEntry(
    createDependencies(
      { getConsumer: async () => ({ resolved: true }) },
      new ContextService(systemContext),
    ),
    {
      admitContext: async () => {
        admissionCount += 1
        return {
          status: 'rejected',
          reason: 'should not be called',
          resolutions: [],
        }
      },
    },
  )
  entry.initialize()

  const validRequest = consumerContextRequest('validation')
  await assert.rejects(
    entry.execute({ ...validRequest, principalReference: '' }),
    TypeError,
  )
  await assert.rejects(
    entry.execute({ ...validRequest, credentialReference: '' }),
    TypeError,
  )
  await assert.rejects(
    entry.execute({ ...validRequest, password: 'not-accepted' }),
    TypeError,
  )
  await assert.rejects(
    entry.execute({
      ...validRequest,
      integrationMetadata: {
        integrationVersion: 'test',
        accessToken: 'not-accepted',
      },
    }),
    TypeError,
  )

  assert.equal(admissionCount, 0)
})

test('validates consumer trust before admission and ignores caller identity references', async () => {
  const principal = {
    consumerId: 'registered-one',
    trustStatus: 'trusted',
    scopes: ['runtime.execute'],
    capabilities: [],
  }
  const trustRequests = []
  let admittedRequest
  const entry = createRuntimeConsumerEntry(
    createDependencies(
      { getConsumer: async () => ({ resolved: true }) },
      new ContextService(systemContext),
    ),
    {
      admitContext: async (request) => {
        admittedRequest = request
        return {
          status: 'admitted',
          resolutions: [],
          contextEnvelope: { systemContext },
        }
      },
    },
    {
      validate: async (request) => {
        trustRequests.push(request)
        return principal
      },
    },
  )
  entry.initialize()

  const response = await entry.execute({
    ...consumerContextRequest('forged-consumer'),
    consumerId: 'caller-controlled-consumer',
    principalReference: 'forged-principal-reference',
    credentialReference: 'credential-registered-one',
    initialContext: {
      identityId: 'caller-identity',
      tenantId: 'caller-tenant',
      workspaceId: 'caller-workspace',
      licenseId: 'caller-license',
      requestedCapabilityIds: ['caller-capability'],
    },
  })

  assert.deepEqual(trustRequests, [{
    requestId: 'client-forged-consumer',
    credentialReference: 'credential-registered-one',
  }])
  assert.equal(response.consumerId, 'registered-one')
  assert.equal(admittedRequest.consumerId, 'registered-one')
  assert.deepEqual(admittedRequest.verifiedPrincipal, principal)
  assert.deepEqual(admittedRequest.initialContext, {})
  assert.equal(admittedRequest.principalReference, undefined)
  assert.equal(
    admittedRequest.operation.request.payload.consumerId,
    'registered-one',
  )
})

test('rejects when trust validation is absent or returns an untrusted principal', async () => {
  let admissionCount = 0
  const dependencies = createDependencies(
    { getConsumer: async () => ({ resolved: true }) },
    new ContextService(systemContext),
  )
  const admission = {
    admitContext: async () => {
      admissionCount += 1
      return {
        status: 'admitted',
        resolutions: [],
        contextEnvelope: { systemContext },
      }
    },
  }
  const request = consumerContextRequest('valid-but-untrusted')

  const withoutValidator = createRuntimeConsumerEntry(dependencies, admission)
  withoutValidator.initialize()
  await assert.rejects(
    withoutValidator.execute(request),
    (error) => error instanceof ConsumerTrustValidationError
      && error.code === 'unavailable',
  )

  const withUntrustedPrincipal = createRuntimeConsumerEntry(
    dependencies,
    admission,
    {
      validate: async () => ({
        consumerId: 'valid-but-untrusted',
        trustStatus: 'pending',
        scopes: [],
        capabilities: [],
      }),
    },
  )
  withUntrustedPrincipal.initialize()
  await assert.rejects(
    withUntrustedPrincipal.execute({
      ...request,
      principalReference: 'forged-principal-reference',
    }),
    (error) => error instanceof ConsumerTrustValidationError
      && error.code === 'rejected',
  )

  const withoutRuntimeScope = createRuntimeConsumerEntry(
    dependencies,
    admission,
    {
      validate: async () => ({
        consumerId: 'valid-but-untrusted',
        trustStatus: 'trusted',
        scopes: [],
        capabilities: [],
      }),
    },
  )
  withoutRuntimeScope.initialize()
  await assert.rejects(
    withoutRuntimeScope.execute(request),
    (error) => error instanceof ConsumerTrustValidationError
      && error.code === 'rejected',
  )

  assert.equal(admissionCount, 0)
})

test('composition fails immediately without all injected authorities', () => {
  const dependencies = createDependencies(
    { getConsumer: async () => ({ resolved: true }) },
    new ContextService(systemContext),
  )
  dependencies.authorities = undefined
  dependencies.consumerTrustRepository = {
    getConsumerById: async () => unavailableAuthority,
    getConsumerByReference: async () => unavailableAuthority,
    getConsumerConfiguration: async () => unavailableAuthority,
    exists: async () => unavailableAuthority,
    isEnabled: async () => unavailableAuthority,
  }
  const admission = { admitContext: async () => { throw new Error('must not run') } }
  assert.throws(
    () => createTrustedEntry(dependencies, admission),
    /requires Authorities/,
  )
  dependencies.authorities = { ...createAuthorities(), session: undefined }
  assert.throws(
    () => createTrustedEntry(dependencies, admission),
    /requires Authorities/,
  )
})

test('each unavailable Authority fails sequentially before Runtime Admission', async () => {
  const stages = [
    'consumerTrust',
    'session',
    'identity',
    'license',
    'capability',
    'workspace',
  ]

  for (const failedStage of stages) {
    let admissionCount = 0
    const calls = []
    const resolutions = {}
    const dependencies = createDependencies(
      { getConsumer: async () => ({ resolved: true }) },
      new ContextService(systemContext),
      undefined,
      createAuthorities(failedStage, calls, resolutions),
    )
    let orchestrationResult
    let initialContext
    dependencies.authorityOrchestrator = {
      execute: async (context) => {
        initialContext = context
        const initialContextSnapshot = {
          ...context,
          capabilityReferences: [...context.capabilityReferences],
          integrationMetadata: { ...context.integrationMetadata },
        }
        orchestrationResult = await new AuthorityOrchestrator(
          dependencies.authorities,
          trustedConsumerValidator,
          testEvidence,
        ).execute(context)
        assert.deepEqual(context, initialContextSnapshot)
        return orchestrationResult
      },
    }
    const entry = createTrustedEntry(dependencies, {
      admitContext: async () => {
        admissionCount += 1
        return {
          status: 'admitted',
          resolutions: [],
          contextEnvelope: { systemContext },
        }
      },
    })
    entry.initialize()

    await assert.rejects(
      entry.execute(consumerContextRequest(`failed-${failedStage}`)),
      (error) => error instanceof ConsumerTrustValidationError
        && error.code === 'unavailable',
    )
    assert.deepEqual(calls, stages.slice(0, stages.indexOf(failedStage) + 1))
    assert.equal(admissionCount, 0)
    assert.equal(orchestrationResult.status, 'unavailable')
    assert.equal(initialContext.credentialReference, `credential-failed-${failedStage}`)
    assert.equal(initialContext.sessionReference, `principal-failed-${failedStage}`)
    assert.equal(initialContext.integrationMetadata.integrationVersion, 'test')
    assert.equal(initialContext.runtimeRequest.kind, 'consumer-context')

    const expectedResultFields = {
      consumerTrust: [],
      session: ['consumerPrincipal'],
      identity: ['consumerPrincipal', 'sessionValidation'],
      license: [
        'consumerPrincipal',
        'sessionValidation',
        'globalIdentityResolution',
      ],
      capability: [
        'consumerPrincipal',
        'sessionValidation',
        'globalIdentityResolution',
        'licenseResolution',
      ],
      workspace: [
        'consumerPrincipal',
        'sessionValidation',
        'globalIdentityResolution',
        'licenseResolution',
        'capabilityResolutions',
      ],
    }
    const context = orchestrationResult.context
    const expectedFields = expectedResultFields[failedStage]
    for (const field of expectedFields) {
      assert.notEqual(context[field], undefined, `${failedStage} missing prior ${field}`)
    }
    assert.equal(
      context[{
        consumerTrust: 'consumerPrincipal',
        session: 'sessionValidation',
        identity: 'globalIdentityResolution',
        license: 'licenseResolution',
        capability: 'capabilityResolutions',
        workspace: 'workspaceLaunchResolution',
      }[failedStage]],
      undefined,
    )
    if (expectedFields.includes('consumerPrincipal')) {
      assert.strictEqual(context.consumerPrincipal, resolutions.consumerTrust)
    }
    if (expectedFields.includes('sessionValidation')) {
      assert.strictEqual(context.sessionValidation, resolutions.session)
    }
    if (expectedFields.includes('globalIdentityResolution')) {
      assert.strictEqual(context.globalIdentityResolution, resolutions.identity)
    }
    if (expectedFields.includes('licenseResolution')) {
      assert.strictEqual(context.licenseResolution, resolutions.license)
    }
    if (expectedFields.includes('capabilityResolutions')) {
      assert.strictEqual(context.capabilityResolutions[0], resolutions.capability)
    }
  }
})

test('DI-injected Authority Orchestrator executes the complete pipeline in order', async () => {
  const calls = []
  const resolutions = {}
  const orchestrator = new AuthorityOrchestrator(
    createAuthorities(undefined, calls, resolutions),
    trustedConsumerValidator,
    testEvidence,
  )
  const dependencies = createDependencies(
    { getConsumer: async () => ({ resolved: true }) },
    new ContextService(systemContext),
    undefined,
    createAuthorities('consumerTrust'),
  )
  dependencies.authorityOrchestrator = orchestrator
  let admissionCount = 0
  let admittedRequest
  const entry = createTrustedEntry(dependencies, {
    admitContext: async (request) => {
      admissionCount += 1
      admittedRequest = request
      return {
        status: 'admitted',
        resolutions: [],
        contextEnvelope: { systemContext },
      }
    },
  })
  entry.initialize()

  const response = await entry.execute(consumerContextRequest('orchestrated'))

  assert.equal(response.consumerId, 'orchestrated')
  assert.deepEqual(calls, [
    'consumerTrust',
    'session',
    'identity',
    'license',
    'capability',
    'workspace',
  ])
  assert.equal(admissionCount, 1)
  assert.equal(admittedRequest.authorityExecutionContext.consumerPrincipal.consumerId, 'orchestrated')
  assert.strictEqual(
    admittedRequest.authorityExecutionContext.consumerPrincipal,
    resolutions.consumerTrust,
  )
  assert.strictEqual(
    admittedRequest.authorityExecutionContext.sessionValidation,
    resolutions.session,
  )
  assert.strictEqual(
    admittedRequest.authorityExecutionContext.globalIdentityResolution,
    resolutions.identity,
  )
  assert.strictEqual(
    admittedRequest.authorityExecutionContext.licenseResolution,
    resolutions.license,
  )
  assert.strictEqual(
    admittedRequest.authorityExecutionContext.capabilityResolutions[0],
    resolutions.capability,
  )
  assert.strictEqual(
    admittedRequest.authorityExecutionContext.workspaceLaunchResolution,
    resolutions.workspace,
  )
  assert.strictEqual(
    admittedRequest.authorityExecutionContext.workspaceResolution,
    resolutions.workspace.workspace,
  )
})

test('does not execute runtime operations when admission rejects', async () => {
  let consumerLookupCount = 0
  const entry = createTrustedEntry(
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

test('rejects context-resolution helpers that lack the consumer Authority envelope', async () => {
  let admissionCount = 0
  const entry = createTrustedEntry(
    createDependencies({
      getConsumer: async (consumerId) => ({
        consumerId,
        status: 'active',
        resolved: true,
      }),
    }, new ContextService(systemContext)),
    {
      admitContext: async () => {
        admissionCount += 1
        return {
          status: 'admitted',
          resolutions: [],
          contextEnvelope: { systemContext },
        }
      },
    },
  )
  entry.initialize()

  await assert.rejects(
    entry.resolveConsumerContext({
      requestId: 'helper-request',
      consumerId: 'helper-consumer',
      timestamp: new Date().toISOString(),
      payload: { consumerId: 'helper-consumer' },
    }),
    (error) => error instanceof ConsumerTrustValidationError
      && error.code === 'unavailable',
  )
  assert.equal(admissionCount, 0)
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
