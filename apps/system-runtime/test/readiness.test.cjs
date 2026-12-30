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

test('One verifier accepts a single credential source and fails closed on file errors', t => {
  const fs = require('node:fs')
  const { readOneVerifierCredential } = require('../dist/one-session-resolution')
  const dir = fs.mkdtempSync(require('node:os').tmpdir() + '/one-verify-')
  t.after(() => fs.rmSync(dir, { recursive: true }))
  const file = dir + '/credential'
  const env = { ONE_RUNTIME_SESSION_VERIFIER_SECRET_FILE: file }
  const secret = 'a'.repeat(32)
  assert.equal(readOneVerifierCredential(env), undefined)
  for (const invalid of ['', 'short', secret + '\nextra', ' ' + secret]) {
    fs.writeFileSync(file, invalid)
    assert.equal(readOneVerifierCredential(env), undefined)
  }
  fs.writeFileSync(file, secret + '\r\n')
  assert.equal(readOneVerifierCredential(env), secret)
  const direct = { ONE_RUNTIME_SESSION_VERIFIER_SECRET: secret }
  assert.equal(readOneVerifierCredential(direct), secret)
  assert.equal(readOneVerifierCredential({ ...direct, ...env }), undefined)
})
