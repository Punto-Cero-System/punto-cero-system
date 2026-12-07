const assert = require('node:assert/strict')
const { test } = require('node:test')

const { UnavailableConsumerTrustAuthority } = require('../dist/adapters/authorities/UnavailableConsumerTrustAuthority.js')
const { UnavailableSessionAuthority } = require('../dist/adapters/authorities/UnavailableSessionAuthority.js')
const { UnavailableIdentityAuthority } = require('../dist/adapters/authorities/UnavailableIdentityAuthority.js')
const { UnavailableLicenseAuthority } = require('../dist/adapters/authorities/UnavailableLicenseAuthority.js')
const { UnavailableCapabilityAuthority } = require('../dist/adapters/authorities/UnavailableCapabilityAuthority.js')
const { UnavailableWorkspaceAuthority } = require('../dist/adapters/authorities/UnavailableWorkspaceAuthority.js')
const { createAuthorities } = require('../dist/index.js')
const { UnavailableAuthorityProvider } = require('../dist/adapters/authorities/UnavailableAuthorityProvider.js')

const unavailable = { status: 'unavailable', reason: 'authority-unavailable' }

test('unconfigured provider reports its reason without changing Authority result contracts', () => {
  const provider = new UnavailableAuthorityProvider()
  assert.deepEqual(provider.getAvailability(), { available: false, reason: 'provider_not_configured' })
  assert.deepEqual(provider.toAuthorityResult(), unavailable)
})

test('all authority placeholders fail closed with an unavailable result', async () => {
  const cases = [
    [new UnavailableConsumerTrustAuthority(), 'validate'],
    [new UnavailableSessionAuthority(), 'validate'],
    [new UnavailableIdentityAuthority(), 'resolve'],
    [new UnavailableLicenseAuthority(), 'resolve'],
    [new UnavailableCapabilityAuthority(), 'resolve'],
    [new UnavailableWorkspaceAuthority(), 'resolve'],
  ]

  for (const [authority, operation] of cases) {
    await assert.doesNotReject(async () => {
      assert.deepEqual(await authority[operation]({}), unavailable)
    })
  }
})

test('authority factory provides all six fail-closed authorities', async () => {
  const authorities = createAuthorities()
  assert.ok(authorities.identity instanceof UnavailableIdentityAuthority)
  assert.ok(authorities.capability instanceof UnavailableCapabilityAuthority)
  assert.ok(authorities.workspace instanceof UnavailableWorkspaceAuthority)
  assert.deepEqual(Object.keys(authorities).sort(), [
    'capability', 'consumerTrust', 'identity', 'license', 'session', 'workspace',
  ])
  for (const [authority, operation] of [
    [authorities.consumerTrust, 'validate'],
    [authorities.session, 'validate'],
    [authorities.identity, 'resolve'],
    [authorities.license, 'resolve'],
    [authorities.capability, 'resolve'],
    [authorities.workspace, 'resolve'],
  ]) {
    assert.deepEqual(
      await authority[operation]({ credentialReference: 'missing' }),
      unavailable,
    )
  }
})
