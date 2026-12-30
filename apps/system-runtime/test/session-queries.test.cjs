const { test } = require('node:test')
const assert = require('node:assert/strict')
const { mkdtempSync, readFileSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { execFileSync } = require('node:child_process')
const https = require('node:https')
const { governedCore } = require('../dist/governed-core')

test('session queries transmit only their own credentials over mTLS', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'session-query-'))
  let server
  try {
    const cert = join(dir, 'cert.pem'), key = join(dir, 'key.pem')
    execFileSync('openssl', ['req','-x509','-newkey','rsa:2048','-nodes','-days','1',
      '-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost','-keyout',key,'-out',cert],
      {stdio:'ignore'})
    const seen = []
    server = https.createServer({key:readFileSync(key),cert:readFileSync(cert),
      ca:readFileSync(cert),requestCert:true,rejectUnauthorized:true}, (req,res) => {
      let body = ''
      req.on('data', chunk => body += chunk)
      req.on('end', () => {
        seen.push({auth:req.headers.authorization,id:req.headers['x-request-id'],authorized:req.socket.authorized})
        const payload = JSON.parse(body)
        res.writeHead(200, {'Content-Type':'application/json','X-Core-Trace':'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'})
        res.end(JSON.stringify({status:'FOUND',found:true,state:'active',consumer_reference:payload.consumer_reference}))
      })
    })
    await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
    const origin = 'https://127.0.0.1:' + server.address().port
    const core = governedCore({endpoint:origin+'/api/v1/ejecutar',coreVersion:'1',timeout:5000,
      tls:{caFile:cert,clientCertFile:cert,clientKeyFile:key,serverName:'localhost',rejectUnauthorized:true}},origin)
    assert.throws(() => core.sessionQueries('invalid','req'))
    assert.throws(() => core.sessionQueries('Bearer a.b.c','bad id'))
    const a = core.sessionQueries('Bearer a.b.c','req-a')
    const b = core.sessionQueries('Bearer d.e.f','req-b')
    const results = await Promise.all([a.validateConsumer('consumer-a'),b.validateConsumer('consumer-b')])
    assert.deepEqual(results.map(r=>r.status),['FOUND','FOUND'])
    assert.equal((await core.queries.validateConsumer('consumer-c')).status,'FOUND')
    assert.deepEqual(seen.sort((a,b)=>(a.id||'').localeCompare(b.id||'')),[
      {auth:undefined,id:undefined,authorized:true},
      {auth:'Bearer a.b.c',id:'req-a',authorized:true},
      {auth:'Bearer d.e.f',id:'req-b',authorized:true}
    ])
  } finally {
    if (server) await new Promise(resolve => server.close(resolve))
    rmSync(dir,{recursive:true,force:true})
  }
})

test('production Core configuration requires matching HTTPS origins and mutual TLS', () => {
  const { getRuntimeCoreConfig } = require('../dist/runtime-composition')
  const dir = mkdtempSync(join(tmpdir(), 'runtime-config-'))
  const cert = join(dir, 'cert.pem'), key = join(dir, 'key.pem')
  const settings = {
    CORE_HTTP_ENVIRONMENT: 'production', CORE_HTTP_ENDPOINT: 'https://core.example.invalid/api/v1/ejecutar',
    CORE_HTTP_VERSION: '1', CORE_HTTP_TIMEOUT: '5000', CORE_HTTP_ALLOW_INSECURE_LOOPBACK: 'false',
    CORE_BRIDGE_URL: 'https://core.example.invalid', CORE_TLS_CA_FILE: cert,
    CORE_TLS_SERVER_NAME: 'core.example.invalid', CORE_TLS_CLIENT_CERT_FILE: cert, CORE_TLS_CLIENT_KEY_FILE: key,
  }
  const saved = Object.fromEntries(Object.keys(settings).map(k => [k, process.env[k]]))
  try {
    execFileSync('openssl', ['req','-x509','-newkey','rsa:2048','-nodes','-days','1',
      '-subj','/CN=core.example.invalid','-keyout',key,'-out',cert], {stdio:'ignore'})
    Object.assign(process.env, settings)
    assert.ok(getRuntimeCoreConfig())
    for (const [name, value] of [
      ['CORE_TLS_CLIENT_CERT_FILE', ''], ['CORE_TLS_CLIENT_KEY_FILE', ''],
      ['CORE_HTTP_ALLOW_INSECURE_LOOPBACK', 'true'], ['CORE_BRIDGE_URL', ''],
      ['CORE_BRIDGE_URL', 'https://other.example.invalid'], ['CORE_HTTP_VERSION', '2'],
      ['CORE_HTTP_ENDPOINT', 'http://core.example.invalid/api/v1/ejecutar'],
      ['CORE_BRIDGE_URL', 'https://core.example.invalid/other'],
    ]) {
      process.env[name] = value
      assert.equal(getRuntimeCoreConfig(), undefined, name)
      process.env[name] = settings[name]
    }
  } finally {
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    }
    rmSync(dir,{recursive:true,force:true})
  }
})

test('Runtime database secret configuration rejects ambiguous or invalid inputs', async () => {
  const { openPersistence } = require('../dist/postgres')
  const { writeFileSync } = require('node:fs')
  const dir = mkdtempSync(join(tmpdir(), 'runtime-db-config-'))
  const file = join(dir, 'connection')
  try {
    writeFileSync(file, 'postgresql://fixture@localhost/fixture\n')
    const db = openPersistence({ RUNTIME_DATABASE_URL_FILE: file })
    await db.close()
    assert.throws(() => openPersistence({ RUNTIME_DATABASE_URL_FILE: file,
      RUNTIME_DATABASE_URL: 'postgresql://fixture@localhost/fixture' }))
    assert.throws(() => openPersistence({ RUNTIME_DATABASE_URL_FILE: file, RUNTIME_DATABASE_HOST: 'localhost' }))
    assert.throws(() => openPersistence({ RUNTIME_DATABASE_URL_FILE: '' }))
    assert.throws(() => openPersistence({ RUNTIME_DATABASE_URL_FILE: join(dir, 'missing') }))
    writeFileSync(file, 'postgresql://fixture@localhost/fixture?sslmode=disable')
    assert.throws(() => openPersistence({ RUNTIME_DATABASE_URL_FILE: file }))
    writeFileSync(file, '')
    assert.throws(() => openPersistence({ RUNTIME_DATABASE_URL_FILE: file }))
  } finally {
    rmSync(dir,{recursive:true,force:true})
  }
})
