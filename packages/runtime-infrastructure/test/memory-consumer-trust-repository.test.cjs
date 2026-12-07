const assert = require('node:assert/strict')
const { test } = require('node:test')

const { MemoryConsumerTrustRepository } = require('../dist/adapters/consumer-trust/MemoryConsumerTrustRepository.js')
const { createConsumerTrustRepository } = require('../dist/index.js')
const { ConsumerTrustService } = require('../dist/adapters/consumer-trust/ConsumerTrustService.js')
const { ConsumerTrustAuthority } = require('../dist/adapters/consumer-trust/ConsumerTrustAuthority.js')

const enabled = {
  consumerId: 'consumer-a',
  enabled: true,
  issuerReference: 'issuer-a',
  audienceReference: 'runtime',
  allowedScopes: ['runtime.execute'],
  credentialReference: 'reference-a',
  metadata: { category: 'test' },
}
const disabled = { ...enabled, consumerId: 'consumer-b', credentialReference: 'reference-b', enabled: false }
const invalid = { ...enabled, consumerId: 'consumer-c', credentialReference: 'reference-c', issuerReference: '' }
const unavailable = { status: 'unavailable', reason: 'authority-unavailable' }

test('factory supplies an empty independent repository compatible with the service and authority', async () => {
  const first = createConsumerTrustRepository()
  const second = createConsumerTrustRepository()
  assert.notEqual(first, second)
  assert.deepEqual(await first.getConsumerById('missing'), { status: 'resolved', value: null })
  assert.deepEqual(await first.getConsumerByReference('missing'), { status: 'resolved', value: null })
  const service = new ConsumerTrustService(first)
  assert.deepEqual(await service.getConfigurationByReference('missing'), unavailable)
  assert.deepEqual(
    await new ConsumerTrustAuthority(service).validate({ requestId: 'request', credentialReference: 'missing' }),
    unavailable,
  )
})

test('memory repository reads by ID and credential reference and returns only enabled records', async () => {
  const source = { ...enabled, allowedScopes: [...enabled.allowedScopes], metadata: { ...enabled.metadata } }
  const repository = new MemoryConsumerTrustRepository([source, disabled])
  source.allowedScopes.push('changed')
  source.metadata.category = 'changed'

  assert.deepEqual(await repository.findByConsumerId(enabled.consumerId), enabled)
  assert.deepEqual(await repository.findByCredentialReference(enabled.credentialReference), enabled)
  assert.deepEqual(await repository.findByConsumerId(disabled.consumerId), disabled)
  assert.equal(await repository.findByConsumerId('missing'), null)
  assert.equal(await repository.findByCredentialReference('missing'), null)
  assert.deepEqual(await repository.findAllEnabled(), [enabled])
  const returned = await repository.findByConsumerId(enabled.consumerId)
  returned.allowedScopes.push('changed')
  returned.metadata.category = 'changed'
  assert.deepEqual(await repository.findByCredentialReference(enabled.credentialReference), enabled)
  assert.deepEqual(await new MemoryConsumerTrustRepository().findAllEnabled(), [])
})

test('ambiguous identifiers fail closed rather than selecting a conflicting record', async () => {
  const repository = new MemoryConsumerTrustRepository([
    enabled,
    { ...disabled, credentialReference: enabled.credentialReference },
    { ...invalid, consumerId: enabled.consumerId },
  ])
  assert.equal(await repository.findByConsumerId(enabled.consumerId), null)
  assert.equal(await repository.findByCredentialReference(enabled.credentialReference), null)
  assert.equal(await repository.findByCredentialReference(invalid.credentialReference), null)
  assert.deepEqual(await repository.findAllEnabled(), [])
  assert.deepEqual(await new ConsumerTrustService(repository).getConfigurationByReference(enabled.credentialReference), unavailable)
})

test('service interprets repository data and runtime authority remains unavailable', async () => {
  const repository = new MemoryConsumerTrustRepository([enabled, disabled, invalid])
  const service = new ConsumerTrustService(repository)
  const authority = new ConsumerTrustAuthority(service)
  assert.deepEqual(await service.getConsumerById(enabled.consumerId), {
    status: 'resolved', value: { consumerReference: enabled.credentialReference },
  })
  assert.deepEqual(await service.getConfigurationByReference(enabled.credentialReference), {
    status: 'resolved',
    value: { issuer: enabled.issuerReference, audience: enabled.audienceReference, authorizedScopes: enabled.allowedScopes },
  })
  for (const reference of [disabled.credentialReference, invalid.credentialReference, 'missing']) {
    assert.deepEqual(await service.getConfigurationByReference(reference), unavailable)
    assert.deepEqual(await authority.validate({ requestId: 'request', credentialReference: reference }), unavailable)
  }
  assert.deepEqual(await service.getConsumerById(disabled.consumerId), unavailable)
  assert.deepEqual(await service.getConsumerById('missing'), unavailable)
  assert.deepEqual(await authority.validate({ requestId: 'request', credentialReference: enabled.credentialReference }), unavailable)
})
