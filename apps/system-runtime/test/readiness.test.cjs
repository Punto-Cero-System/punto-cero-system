const test = require('node:test')
const assert = require('node:assert/strict')
const { productionReady, getRuntimeComposition } = require('../dist/runtime-composition')
const { openPersistence } = require('../dist/postgres')

test('every production gate is necessary', () => {
  const keys = Object.keys(getRuntimeComposition().gates)
  assert.equal(keys.length, 8)
  const verified = Object.fromEntries(keys.map(key => [key, true]))
  assert.equal(productionReady(verified), true)
  for (const key of keys) assert.equal(productionReady({ ...verified, [key]: false }), false, key)
})

test('production refuses socket and TLS overrides', () => {
  assert.throws(() => openPersistence({ RUNTIME_DATABASE_URL: 'postgres://db/runtime?sslmode=disable' }))
  assert.throws(() => openPersistence({ RUNTIME_DATABASE_HOST: '/tmp', RUNTIME_DATABASE_PORT: '5432',
    RUNTIME_DATABASE_USER: 'runtime', RUNTIME_DATABASE_NAME: 'runtime' }))
})
