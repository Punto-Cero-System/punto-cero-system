const assert = require('node:assert/strict')
const { test } = require('node:test')

const {
  ConsumerTrustRepositoryAdapter,
} = require('../dist/adapters/consumer-trust/ConsumerTrustRepositoryAdapter.js')
const {
  ConsumerTrustService,
} = require('../dist/adapters/consumer-trust/ConsumerTrustService.js')
const {
  ConsumerTrustAuthority,
} = require('../dist/adapters/consumer-trust/ConsumerTrustAuthority.js')

const reference = 'consumer-reference:punto-cero-one'
const disabledReference = 'consumer-reference:disabled-consumer'
const unavailable = { status: 'unavailable', reason: 'authority-unavailable' }

test('repository finds records by their distinct ID and reference and returns trust configuration', async () => {
  const repository = new ConsumerTrustRepositoryAdapter()
  const byId = await repository.getConsumerById('punto-cero-one')
  const byReference = await repository.getConsumerByReference(reference)

  assert.equal(byId.status, 'resolved')
  assert.deepEqual(byReference, byId)
  assert.deepEqual(byId.value, {
    consumerId: 'punto-cero-one',
    consumerReference: reference,
    enabled: true,
    issuer: 'in-memory-test-issuer',
    audience: 'system-runtime',
    allowedScopes: ['runtime.execute'],
    metadata: {},
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  })
  assert.deepEqual(await repository.getConsumerById(reference), { status: 'resolved', value: null })
  assert.deepEqual(await repository.getConsumerByReference('punto-cero-one'), { status: 'resolved', value: null })
  assert.deepEqual(await repository.getConsumerConfiguration(reference), {
    status: 'resolved',
    value: {
      issuer: byId.value.issuer,
      audience: byId.value.audience,
      authorizedScopes: byId.value.allowedScopes,
    },
  })
  byId.value.allowedScopes.push('modified')
  byId.value.metadata.modified = 'yes'
  assert.deepEqual(await repository.getConsumerByReference(reference), byReference)
})

test('repository reports disabled and missing consumers as data, not policy decisions', async () => {
  const repository = new ConsumerTrustRepositoryAdapter()
  assert.equal((await repository.getConsumerById('disabled-consumer')).value.enabled, false)
  assert.deepEqual(await repository.exists(reference), { status: 'resolved', value: true })
  assert.deepEqual(await repository.isEnabled(reference), { status: 'resolved', value: true })
  assert.deepEqual(await repository.exists(disabledReference), { status: 'resolved', value: true })
  assert.deepEqual(await repository.isEnabled(disabledReference), { status: 'resolved', value: false })
  assert.deepEqual(await repository.getConsumerById('missing'), { status: 'resolved', value: null })
  assert.deepEqual(await repository.getConsumerByReference('missing'), { status: 'resolved', value: null })
  assert.deepEqual(await repository.getConsumerConfiguration('missing'), { status: 'resolved', value: null })
  assert.deepEqual(await repository.exists('missing'), { status: 'resolved', value: false })
  assert.deepEqual(await repository.isEnabled('missing'), { status: 'resolved', value: false })
})

test('service applies fail-closed policy to in-memory records and authority still cannot establish identity', async () => {
  const repository = new ConsumerTrustRepositoryAdapter()
  const service = new ConsumerTrustService(repository)
  const authority = new ConsumerTrustAuthority(service)
  const expected = await repository.getConsumerById('punto-cero-one')

  assert.deepEqual(await service.getConsumerById('punto-cero-one'), expected)
  assert.deepEqual(await service.getConsumerByReference(reference), expected)
  assert.deepEqual(await service.getConfigurationByReference(reference), await repository.getConsumerConfiguration(reference))
  for (const [id, ref] of [
    ['disabled-consumer', disabledReference],
    ['missing', 'missing'],
  ]) {
    assert.deepEqual(await service.getConsumerById(id), unavailable)
    assert.deepEqual(await service.getConsumerByReference(ref), unavailable)
    assert.deepEqual(await service.getConfigurationByReference(ref), unavailable)
    assert.deepEqual(await authority.validate({ requestId: 'request', credentialReference: ref }), unavailable)
  }
  assert.deepEqual(await authority.validate({ requestId: 'request', credentialReference: reference }), unavailable)
})
