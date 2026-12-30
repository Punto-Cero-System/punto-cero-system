// Isolated database integration. Never point this test at an existing deployment.
const assert = require('node:assert/strict')
const { test } = require('node:test')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { randomBytes, generateKeyPairSync, sign } = require('node:crypto')
const { Client } = require('pg')
const { ConsumerProofAuthority, consumerProofMessage, sha256, readConsumerProofHeaders } = require('../dist/consumer-proof')
const { PostgresConsumerCredentialRepository } = require('../dist/postgres-consumer-proof')
const { RequestConsumerTrustAuthority, RequestConsumerTrustValidator, withVerifiedConsumerProof } = require('../dist/consumer-proof-context')

const audience='https://runtime-ci.invalid'
const migrations=join(__dirname,'../../../packages/runtime-infrastructure/migrations')
const url=process.env.TEST_CONSUMER_PROOF_DB_URL

test('consumer proof: four isolated application keys, persistent replay protection, revocation and request binding', {skip:!url}, async t=>{
  const parsed = new URL(url)
  assert.equal(parsed.hostname,'127.0.0.1')
  assert.equal(parsed.pathname,'/consumer_proof_ci')
  const owner=new Client({connectionString:url})
  await owner.connect()
  t.after(()=>owner.end())
  assert.equal((await owner.query("SELECT to_regnamespace('runtime') IS NULL AS empty")).rows[0].empty,true)
  await owner.query(readFileSync(join(migrations,'0001_runtime_persistence.sql'),'utf8'))
  await owner.query(readFileSync(join(migrations,'0002_consumer_credentials.sql'),'utf8'))
  await owner.query(readFileSync(join(migrations,'0003_consumer_proof_binding.sql'),'utf8'))
  const password=randomBytes(24).toString('hex')
  await owner.query("CREATE ROLE ci_proof_runtime LOGIN PASSWORD '"+password+"'")
  await owner.query('GRANT USAGE ON SCHEMA runtime TO ci_proof_runtime')
  await owner.query('GRANT SELECT ON runtime.consumer_credentials TO ci_proof_runtime')
  await owner.query('GRANT SELECT, INSERT ON runtime.consumer_proof_nonces TO ci_proof_runtime')
  const runtimeUrl=new URL(url)
  runtimeUrl.username='ci_proof_runtime'
  runtimeUrl.password=password
  const a=new Client({connectionString:runtimeUrl.href}), b=new Client({connectionString:runtimeUrl.href})
  await Promise.all([a.connect(),b.connect()])
  t.after(async()=>{await Promise.all([a.end(),b.end()])})
  const { verifyConsumerProofStorage } = require('../dist/postgres')
  await verifyConsumerProofStorage(a)
  await owner.query('REVOKE INSERT ON runtime.consumer_proof_nonces FROM ci_proof_runtime')
  await assert.rejects(verifyConsumerProofStorage(a), { code: '42501' })
  await owner.query('GRANT INSERT ON runtime.consumer_proof_nonces TO ci_proof_runtime')
  await verifyConsumerProofStorage(a)
  assert.equal((await a.query('SELECT * FROM runtime.consumer_proof_nonces')).rowCount, 0)
  const repo=new PostgresConsumerCredentialRepository(a)
  const restartRepo=new PostgresConsumerCredentialRepository(b)
  const authority=new ConsumerProofAuthority(repo,audience)
  const restarted=new ConsumerProofAuthority(restartRepo,audience)
  const records=[]
  for (const name of ['one','legal','medical','business','disabled','expired','no-scope']) {
    const key=generateKeyPairSync('ed25519')
    const id='ci-'+name, ref='ci-key:'+name
    const publicKey=key.publicKey.export({type:'spki',format:'der'}).toString('base64url')
    const state=name==='disabled'?'suspended':'active'
    const scopes=name==='no-scope'?['runtime.context.read']:['runtime.execute']
    await owner.query(`INSERT INTO runtime.consumer_credentials
      (credential_reference,consumer_id,audience,public_key,approval_reference,scopes,capabilities,state,valid_from,valid_until)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,now()-interval '2 hours',
        CASE WHEN $9 THEN now()-interval '1 hour' ELSE now()+interval '1 hour' END)`,
      [ref,id,audience,publicKey,'ci-approval:'+name,scopes,['fixture.capability'],state,name==='expired'])
    records.push({id,ref,key})
  }
  const request = (r, overrides={}, signer=r, target=audience) => {
    const message={requestId:'req-'+randomBytes(8).toString('hex'),consumerId:r.id,credentialReference:r.ref,
      authorization:'Bearer fixture.user.session',bodyDigest:sha256(Buffer.from('exact request bytes')),
      nonce:randomBytes(32).toString('base64url'),issuedAt:String(Math.floor(Date.now()/1000)),...overrides}
    return {...message,signature:sign(null,consumerProofMessage(target,message),signer.key.privateKey).toString('base64url')}
  }
  const stage=new RequestConsumerTrustAuthority(), validator=new RequestConsumerTrustValidator()
  const initialRequests=records.slice(0,4).map(r=>request(r))
  assert.equal((await stage.validate(initialRequests[0])).status,'unavailable')
  await assert.rejects(validator.validate(initialRequests[0]),/Consumer proof is unavailable/)
  // Concurrent request-local receipts with no credential/proof data in the principal.
  const results=await Promise.all(initialRequests.map((input,i)=>withVerifiedConsumerProof(authority,input,async()=>{
    const other=initialRequests[(i+1)%4]
    assert.equal((await stage.validate(other)).status,'unavailable')
    const first=await stage.validate(input)
    const second=await validator.validate(input)
    assert.equal(first.status,'resolved')
    assert.deepEqual(first.resolution,second)
    assert.equal(second.consumerId,records[i].id)
    assert.deepEqual(second.scopes,['runtime.execute'])
    assert.deepEqual(second.capabilities,['fixture.capability'])
    assert.equal(second.externalReference,records[i].ref)
    assert.deepEqual(Object.keys(second).sort(),['capabilities','consumerId','externalReference','scopes','trustStatus'])
    second.scopes.push('forged')
    assert.deepEqual((await validator.validate(input)).scopes,['runtime.execute'])
    return second.consumerId
  })))
  assert.ok(results.every((r,i)=>r.status==='verified' && r.value===records[i].id))
  for(const input of initialRequests) {
    const binding=(await owner.query('SELECT body_digest, authorization_digest, signature_digest FROM runtime.consumer_proof_nonces WHERE credential_reference=$1 AND nonce=$2',[input.credentialReference,input.nonce])).rows[0]
    assert.deepEqual(binding,{body_digest:input.bodyDigest,authorization_digest:sha256(input.authorization),signature_digest:sha256(input.signature)})
    assert.equal((await restarted.verify(input)).status,'rejected')
    assert.equal((await stage.validate(input)).status,'unavailable')
  }
  const r=records[0], other=records[1]
  // Correct signature for a different consumer/key/audience is not accepted.
  for (const invalid of [
    request(r,{},other),request(r,{consumerId:other.id}),
    request(r,{credentialReference:other.ref}),request(r,{},r,'https://other.invalid'),
    request(r,{issuedAt:String(Math.floor(Date.now()/1000)-120)}),
    request(r,{issuedAt:String(Math.floor(Date.now()/1000)+30)}),
    request(r,{nonce:'bad'}),request(records[4]),request(records[5]),request(records[6]),
    {...request(r),bodyDigest:sha256('tampered')},
    {...request(r),authorization:'Bearer different.user.session'},
    {...request(r),requestId:'different'},
    {...request(r),signature:'invalid'},
  ]) assert.equal((await authority.verify(invalid)).status,'rejected')
  assert.equal(readConsumerProofHeaders({'x-consumer-nonce':['x','y'],'x-consumer-issued-at':['a'],'x-consumer-proof':['b']}),undefined)
  assert.equal(readConsumerProofHeaders({}),undefined)
  assert.ok(readConsumerProofHeaders({'x-consumer-nonce':['x'],'x-consumer-issued-at':['a'],'x-consumer-proof':['b']}))
  const race=request(r)
  const raceResults=await Promise.all([authority.verify(race),restarted.verify(race)])
  assert.deepEqual(raceResults.map(x=>x.status).sort(),['rejected','verified'])
  // Real role restrictions and durable history.
  const before=(await owner.query('SELECT count(*)::int AS n FROM runtime.consumer_proof_nonces')).rows[0].n
  assert.equal(before,5)
  await assert.rejects(a.query("UPDATE runtime.consumer_credentials SET state='revoked'"),e=>e.code==='42501')
  await assert.rejects(a.query('DELETE FROM runtime.consumer_proof_nonces'),e=>e.code==='42501')
  await assert.rejects(owner.query("UPDATE runtime.consumer_credentials SET approval_reference='changed' WHERE credential_reference=$1",[r.ref]),e=>e.code==='P0001')
  await owner.query("UPDATE runtime.consumer_credentials SET state='revoked' WHERE credential_reference=$1",[r.ref])
  assert.equal((await authority.verify(request(r))).status,'rejected')
  assert.equal((await restarted.verify(request(r))).status,'rejected')
  await assert.rejects(owner.query("UPDATE runtime.consumer_credentials SET state='active' WHERE credential_reference=$1",[r.ref]),e=>e.code==='P0001')
  assert.equal((await restarted.verify(request(other))).status,'verified')
  const unavailable=new ConsumerProofAuthority({async findActive(){throw Error('offline')},async claimNonce(){assert.fail()}},audience)
  assert.equal((await unavailable.verify(request(other))).status,'unavailable')
  // The database rejects a proof when a credential is suspended after its public key lookup.
  const staleRepo={findActive:async ref=>{
    const found=await repo.findActive(ref)
    await owner.query("UPDATE runtime.consumer_credentials SET state='suspended' WHERE credential_reference=$1",[ref])
    return found
  },claimNonce:(credential,input)=>repo.claimNonce(credential,input)}
  assert.equal((await new ConsumerProofAuthority(staleRepo,audience).verify(request(records[2]))).status,'rejected')
  assert.equal((await owner.query('SELECT count(*)::int AS n FROM runtime.consumer_proof_nonces')).rows[0].n,6)
})
