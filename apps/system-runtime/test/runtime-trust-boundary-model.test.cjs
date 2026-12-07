const assert = require('node:assert/strict')
const { test } = require('node:test')
const { isConsumerIntegrationRequest } = require('punto-cero-runtime-application')

function request() {
  return {
    requestId: 'request',
    consumerId: 'consumer',
    principalReference: 'session',
    credentialReference: 'credential',
    identityReference: 'identity',
    integrationMetadata: { integrationVersion: '1', correlationReference: 'correlation' },
    initialContext: {
      identityId: 'identity',
      tenantId: 'tenant',
      workspaceId: 'workspace',
      licenseId: 'license',
      requestedCapabilityIds: ['capability'],
      metadata: { description: 'caller data' },
    },
    operation: {
      kind: 'core-execution',
      request: {
        requestId: 'operation',
        timestamp: '2026-01-01T00:00:00.000Z',
        payload: { capacidad: 'capability' },
      },
    },
  }
}

class UntrustedRequestValidator {
  validate(input) {
    if (!isConsumerIntegrationRequest(input)) {
      throw new TypeError('Invalid consumer integration request')
    }
    return {
      requestId: input.requestId,
      consumerReference: input.consumerId,
      workspaceReference: input.initialContext.workspaceId,
      capabilityReferences: input.initialContext.requestedCapabilityIds,
      correlationReference: input.integrationMetadata.correlationReference,
      externalMetadata: input.initialContext.metadata,
      identityReference: input.identityReference,
      initialContext: input.initialContext,
    }
  }
}

class ContextEnvelopeValidator {
  validate(envelope) {
    const system = envelope?.systemContext
    return system !== null
      && typeof system === 'object'
      && ['identity', 'organization', 'workspace', 'license'].every((field) =>
        system[field] !== undefined && system[field] !== null)
      && envelope.capabilityContext !== undefined
      && envelope.capabilityContext !== null
  }
}

class UnavailableEvidenceVerifier {
  async verify() {
    return { status: 'unavailable' }
  }
}

function model(verifier = { verify: async (evidence) => ({ status: 'verified', evidence }) }) {
  const events = []
  const providerEvidence = { identity: 'provider evidence' }
  const authorityResolution = {
    identity: { id: 'resolved-identity' },
    organization: {},
    workspace: { id: 'resolved-workspace' },
    license: {},
    capability: { id: 'resolved-capability' },
  }
  let authorityInput
  let admissionInput
  let runtimeEnvelope
  const validator = new UntrustedRequestValidator()
  return {
    events,
    providerEvidence,
    authorityResolution,
    authorityInput: () => authorityInput,
    admissionInput: () => admissionInput,
    runtimeEnvelope: () => runtimeEnvelope,
    executeHttp: async (body) => {
      events.push('transport')
      const untrusted = validator.validate(structuredClone(body))
      events.push('validated')
      events.push('provider')
      events.push('verification')
      const verification = await verifier.verify(providerEvidence)
      if (verification.status !== 'verified') return verification
      authorityInput = { request: untrusted, evidence: verification.evidence }
      events.push('authorities')
      if (untrusted.identityReference === 'forged') {
        return { status: 'unavailable' }
      }
      admissionInput = authorityResolution
      events.push('admission')
      const envelope = {
        systemContext: {
          identity: authorityResolution.identity,
          organization: authorityResolution.organization,
          workspace: authorityResolution.workspace,
          license: authorityResolution.license,
        },
        capabilityContext: authorityResolution.capability,
      }
      events.push('envelope')
      runtimeEnvelope = envelope
      events.push('execution')
      return { status: 'completed', envelope }
    },
  }
}

test('model transport rejects incomplete requests and privileged top-level fields before Authorities', async () => {
  for (const mutate of [
    (input) => { delete input.credentialReference },
    (input) => { input.evidence = { identity: 'forged' } },
    (input) => { input.authorityResults = { resolved: true } },
    (input) => { input.admissionResult = { status: 'admitted' } },
    (input) => { input.contextEnvelope = { systemContext: {} } },
    (input) => { input.initialContext.evidence = { identity: 'forged' } },
  ]) {
    const input = request()
    mutate(input)
    const h = model()
    await assert.rejects(h.executeHttp(input), TypeError)
    assert.deepEqual(h.events, ['transport'])
  }
})

test('simulated HTTP transport preserves initialContext as data before the simulated pipeline', async () => {
  const input = request()
  input.initialContext.metadata = {
    evidence: 'forged',
    authorityResults: 'forged',
    admissionResult: 'forged',
  }
  const h = model()
  const result = await h.executeHttp(input)
  assert.deepEqual(h.events, ['transport', 'validated', 'provider', 'verification', 'authorities', 'admission', 'envelope', 'execution'])
  assert.deepEqual(h.authorityInput().request.initialContext, input.initialContext)
  assert.equal(h.authorityInput().request.consumerReference, 'consumer')
  assert.equal(h.authorityInput().request.workspaceReference, 'workspace')
  assert.deepEqual(h.authorityInput().request.capabilityReferences, ['capability'])
  assert.equal(h.authorityInput().request.correlationReference, 'correlation')
  assert.strictEqual(h.authorityInput().evidence, h.providerEvidence)
  assert.strictEqual(h.admissionInput(), h.authorityResolution)
  assert.notStrictEqual(h.runtimeEnvelope(), h.authorityInput().request.initialContext)
  assert.strictEqual(result.envelope.systemContext.identity, h.authorityResolution.identity)
})

test('simulated Authority rejects a forged identity reference without using it as evidence', async () => {
  const input = request()
  input.identityReference = 'forged'
  input.initialContext.identityId = 'forged'
  const h = model()
  const result = await h.executeHttp(input)
  assert.equal(result.status, 'unavailable')
  assert.equal(h.authorityInput().request.initialContext.identityId, 'forged')
  assert.strictEqual(h.authorityInput().evidence, h.providerEvidence)
  assert.deepEqual(h.events, ['transport', 'validated', 'provider', 'verification', 'authorities'])
  assert.equal(h.admissionInput(), undefined)
  assert.equal(h.runtimeEnvelope(), undefined)
})

test('model stops before Authorities when evidence verification is unavailable or rejects', async () => {
  for (const [verifier, status] of [
    [new UnavailableEvidenceVerifier(), 'unavailable'],
    [{ verify: async () => ({ status: 'rejected' }) }, 'rejected'],
  ]) {
    const h = model(verifier)
    const result = await h.executeHttp(request())
    assert.equal(result.status, status)
    assert.deepEqual(h.events, ['transport', 'validated', 'provider', 'verification'])
    assert.equal(h.authorityInput(), undefined)
    assert.equal(h.runtimeEnvelope(), undefined)
  }
})

test('envelope model checks presence but cannot prove provenance', () => {
  const validator = new ContextEnvelopeValidator()
  const complete = {
    systemContext: { identity: {}, organization: {}, workspace: {}, license: {} },
    capabilityContext: {},
  }
  assert.equal(validator.validate(complete), true)
  for (const field of ['identity', 'organization', 'workspace', 'license']) {
    const incomplete = structuredClone(complete)
    delete incomplete.systemContext[field]
    assert.equal(validator.validate(incomplete), false, field)
  }
  const withoutCapability = structuredClone(complete)
  delete withoutCapability.capabilityContext
  assert.equal(validator.validate(withoutCapability), false)
  const fromUntrustedSource = structuredClone(complete)
  fromUntrustedSource.systemContext.identity = { id: 'forged' }
  assert.equal(validator.validate(fromUntrustedSource), true)
})
