const { test } = require('node:test')
const assert = require('node:assert/strict')
const { validReadiness, requiredAuthorities } = require('../dist/governed-core')
const { withinAdmission, governedAuthorities, governedEvidence } = require('../dist/governed-authorities')

test('production requires a complete versioned Core report', () => {
  const report = {status:'ready',contract:'governed-admission/v1',authorities:requiredAuthorities}
  assert.ok(validReadiness(report,true))
  assert.equal(validReadiness({status:'ready'},true),false)
  for (const name of requiredAuthorities) {
    assert.equal(validReadiness({...report,authorities:requiredAuthorities.filter(n => n!==name)},true),false)
  }
})

test('concurrent receipt contexts cannot exchange evidence or references', async () => {
  const receipts = ['a','b'].map(id => Object.freeze({ requestId:id, capabilityReference:id,
    licenseReference:id, expiresAt:new Date(Date.now()+30000).toISOString() }))
  await Promise.all(receipts.map((r,i) => withinAdmission(r,async () => {
    const input = { requestId:r.requestId, evidence:r, capabilityId:r.capabilityReference }
    await new Promise(resolve => setImmediate(resolve))
    assert.equal((await governedAuthorities.capability.resolve(input)).status,'resolved')
    assert.equal((await governedAuthorities.license.resolve({...input,licenseId:'foreign'})).status,'unavailable')
    await assert.rejects(governedAuthorities.capability.resolve({...input,evidence:receipts[1-i]}))
    await assert.rejects(governedEvidence.verifier.verify({...input,domain:'workspace',reference:'other'}))
  })))
  await assert.rejects(governedEvidence.provider.getEvidence({requestId:'a'}))
  await assert.rejects(withinAdmission({...receipts[0], expiresAt:'2000-01-01'}, () =>
    governedEvidence.provider.getEvidence({requestId:'a'})))
})
