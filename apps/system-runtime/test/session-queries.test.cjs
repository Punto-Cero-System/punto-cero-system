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
