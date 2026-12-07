const assert = require('node:assert/strict')
const { test } = require('node:test')

const {
  ConsumerTrustAuthority,
} = require('../dist/adapters/consumer-trust/ConsumerTrustAuthority.js')
const {
  ConsumerTrustService,
} = require('../dist/adapters/consumer-trust/ConsumerTrustService.js')

const unavailable = { status: 'unavailable', reason: 'authority-unavailable' }

test('service reports unavailable when its repository is unavailable', async () => {
  const service = new ConsumerTrustService({
    getConsumerById: async () => unavailable,
    getConsumerByReference: async () => unavailable,
    getConsumerConfiguration: async () => unavailable,
    exists: async () => unavailable,
    isEnabled: async () => unavailable,
  })

  assert.deepEqual(
    await service.getConfigurationByReference('credential-reference'),
    unavailable,
  )
})

test('service queries repository lookups and propagates missing configuration as unavailable', async () => {
  const calls = []
  const repository = {
    getConsumerByReference: async (reference) => {
      calls.push(['getConsumerByReference', reference])
      return {
        status: 'resolved',
        value: { consumerReference: `repository-key:${reference}` },
      }
    },
    exists: async (reference) => {
      calls.push(['exists', reference])
      return { status: 'resolved', value: true }
    },
    isEnabled: async (reference) => {
      calls.push(['isEnabled', reference])
      return { status: 'resolved', value: true }
    },
    getConsumerConfiguration: async (reference) => {
      calls.push(['getConsumerConfiguration', reference])
      return unavailable
    },
    getConsumerById: async () => unavailable,
  }
  const service = new ConsumerTrustService(repository)

  assert.deepEqual(
    await service.getConfigurationByReference('credential-reference'),
    unavailable,
  )
  assert.deepEqual(calls, [
    ['getConsumerByReference', 'credential-reference'],
    ['exists', 'credential-reference'],
    ['isEnabled', 'credential-reference'],
    ['getConsumerConfiguration', 'credential-reference'],
  ])
})

test('Authority queries only the service and never creates a principal', async () => {
  const requests = []
  const authority = new ConsumerTrustAuthority({
    getConfigurationByReference: async (reference) => {
      requests.push(reference)
      return {
        status: 'resolved',
        value: {
          issuer: 'https://issuer.example',
          audience: 'runtime',
          authorizedScopes: ['runtime.execute'],
        },
      }
    },
  })

  assert.deepEqual(
    await authority.validate({
      requestId: 'request-one',
      credentialReference: 'credential-reference',
    }),
    unavailable,
  )
  assert.deepEqual(requests, ['credential-reference'])
})

test('service fails closed for missing, disabled, or unavailable repository results', async () => {
  const record = { consumerReference: 'reference' }
  const resolved = (value) => ({ status: 'resolved', value })
  const repository = {
    getConsumerById: async () => resolved(record),
    getConsumerByReference: async () => resolved(record),
    exists: async () => resolved(true),
    isEnabled: async () => resolved(true),
    getConsumerConfiguration: async () => resolved({
      issuer: 'issuer',
      audience: 'audience',
      authorizedScopes: ['runtime.execute'],
    }),
  }

  for (const [method, result] of [
    ['getConsumerByReference', resolved(null)],
    ['getConsumerByReference', unavailable],
    ['exists', resolved(false)],
    ['exists', unavailable],
    ['isEnabled', resolved(false)],
    ['isEnabled', unavailable],
    ['getConsumerConfiguration', resolved(null)],
    ['getConsumerConfiguration', unavailable],
    ['getConsumerConfiguration', resolved({ issuer: '', audience: 'audience', authorizedScopes: [] })],
  ]) {
    const service = new ConsumerTrustService({ ...repository, [method]: async () => result })
    assert.deepEqual(await service.getConfigurationByReference('reference'), unavailable, method)
  }

  for (const result of [resolved(null), unavailable]) {
    const service = new ConsumerTrustService({ ...repository, getConsumerById: async () => result })
    assert.deepEqual(await service.getConsumerById('id'), unavailable)
  }
  const disabled = new ConsumerTrustService({ ...repository, isEnabled: async () => resolved(false) })
  assert.deepEqual(await disabled.getConsumerById('id'), unavailable)
})
