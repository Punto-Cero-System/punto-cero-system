const { test } = require('node:test')
const assert = require('node:assert/strict')
const { mkdtempSync, readFileSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { execFileSync } = require('node:child_process')
const https = require('node:https')
const { CoreClientImpl, CoreHttpExecutionClient } = require('punto-cero-core-client')
const { governedCore } = require('../dist/governed-core')
const { withVerifiedExecutionSession, requireExecutionSession } = require('../dist/execution-session')
const fixture = require('../../../packages/core-client/test/fixtures/core-execution-result.json')

test('outbound execution and seven authoritative evidence reads share isolated mTLS session context', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'session-execution-'))
  let server, client
  try {
    const cert = join(dir, 'cert.pem'), key = join(dir, 'key.pem')
    execFileSync('openssl', ['req','-x509','-newkey','rsa:2048','-nodes','-days','1',
      '-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost','-keyout',key,'-out',cert],
      {stdio:'ignore'})
    const seen = [], records = new Map(), revoked = new Set()
    const credentials = ['Bearer a.b.c', 'Bearer d.e.f']
    const ids = ['request-a', 'request-b']
    const traceFor = i => i === 0 ? 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' : 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
    const resultFor = i => {
      const result = structuredClone(fixture.result)
      result.referencia_ejecucion = traceFor(i)
      result.constancias.forEach(({evidencia}, j) => {
        evidencia.identificador = 'evidence-' + i + '-' + j
        evidencia.referencia = traceFor(i)
      })
      return result
    }
    const operationFor = i => ({ ...structuredClone(fixture.request),
      solicitud: {...fixture.request.solicitud, referencia: ids[i]} })
    server = https.createServer({key:readFileSync(key),cert:readFileSync(cert),
      ca:readFileSync(cert),requestCert:true,rejectUnauthorized:true}, (req,res) => {
      let body = ''
      req.on('data', chunk => body += chunk)
      req.on('end', () => {
        const send = (status, payload, trace) => {
          res.writeHead(status, {'Content-Type':'application/json',
            ...(trace ? {'X-Core-Trace':trace} : {}),
            ...(req.headers['x-request-id'] ? {'X-Request-ID':req.headers['x-request-id']} : {})})
          res.end(JSON.stringify(payload))
        }
        if (req.url === '/health/live') return send(200,{status:'live'})
        const auth = req.headers.authorization, id = req.headers['x-request-id']
        const i = credentials.indexOf(auth)
        seen.push({auth,id,path:req.url,authorized:req.socket.authorized,body:JSON.parse(body)})
        if (i < 0 || id !== ids[i] || revoked.has(auth)) return send(503,{status:'UNAVAILABLE'})
        if (req.url === '/api/v1/ejecutar') {
          const result = resultFor(i)
          for (const {evidencia} of result.constancias) records.set(evidencia.identificador,{auth,evidencia})
          return send(200,result,traceFor(i))
        }
        if (req.url === '/internal/v1/evidence/get') {
          const reference = {identifier:JSON.parse(body).identifier}
          const entry = records.get(reference.identifier)
          const found = entry?.auth === auth
          return send(200,{status:found?'FOUND':'FORBIDDEN',reference,evidence:found?entry.evidencia:null},traceFor(i))
        }
        return send(404,{status:'UNAVAILABLE'})
      })
    })
    await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
    const origin = 'https://127.0.0.1:' + server.address().port
    const config = {endpoint:origin+'/api/v1/ejecutar',coreVersion:'1',timeout:5000,
      transport:'http',environment:'development',tls:{caFile:cert,clientCertFile:cert,clientKeyFile:key,
        serverName:'localhost',rejectUnauthorized:true}}
    const governed = governedCore(config,origin)
    client = new CoreClientImpl('session-ci')
    await client.initialize(config)
    const verifier = async (auth,id) => credentials.includes(auth) && ids[credentials.indexOf(auth)] === id
      ? {status:'verified',principalReference:fixture.request.referencia_identidad,sessionReference:'session-'+id,
          expiresAt:'2099-01-01T00:00:00Z'}
      : {status:'rejected'}
    assert.throws(()=>requireExecutionSession(operationFor(0)))
    assert.equal(await governed.verifyEvidence(resultFor(0)),false)
    assert.equal(seen.length,0)
    const rejected = await withVerifiedExecutionSession(verifier,credentials[0],ids[0],'spoof',
      fixture.request.referencia_consumidor,async()=>assert.fail('spoof dispatched'))
    assert.equal(rejected.status,'rejected')
    await assert.rejects(client.executeCore(operationFor(0),{authorization:credentials[0],requestId:ids[1]}),
      /Invalid authenticated execution binding/)
    const insecure = new CoreHttpExecutionClient({endpoint:'http://127.0.0.1:1',coreVersion:'1',
      timeout:500,transport:'http',environment:'test',allowInsecureLoopback:true})
    await assert.rejects(insecure.execute(operationFor(0),{authorization:credentials[0],requestId:ids[0]}),
      /Invalid authenticated execution binding/)
    assert.equal(seen.length,0)
    const runs = await Promise.all(ids.map((id,i)=>withVerifiedExecutionSession(
      verifier,credentials[i],id,fixture.request.referencia_identidad,fixture.request.referencia_consumidor,
      async()=>{
        const operation = operationFor(i)
        assert.throws(()=>requireExecutionSession({...operation,referencia_consumidor:'different'}))
        assert.throws(()=>requireExecutionSession(operationFor(1-i)))
        const session = requireExecutionSession(operation)
        const result = await client.executeCore(operation,session)
        assert.equal(await governed.verifyEvidence(result,session.authorization,session.requestId),true)
        return result
      })))
    assert.deepEqual(runs.map(r=>r.status),['verified','verified'])
    assert.equal(seen.length,16)
    assert.ok(seen.every(r=>r.authorized && r.id===ids[credentials.indexOf(r.auth)]))
    assert.ok(seen.every(r=>!JSON.stringify(r.body).includes('Bearer ')))
    assert.equal(seen.filter(r=>r.path==='/api/v1/ejecutar').length,2)
    assert.equal(seen.filter(r=>r.path==='/internal/v1/evidence/get').length,14)
    assert.throws(()=>requireExecutionSession(operationFor(0)))
    assert.equal(await governed.verifyEvidence(runs[0].value,credentials[1],ids[1]),false)
    const tampered = structuredClone(runs[0].value)
    tampered.constancias[0].evidencia.causa='tampered'
    assert.equal(await governed.verifyEvidence(tampered,credentials[0],ids[0]),false)
    const duplicate = structuredClone(runs[0].value)
    duplicate.constancias[1]=duplicate.constancias[0]
    assert.equal(await governed.verifyEvidence(duplicate,credentials[0],ids[0]),false)
    revoked.add(credentials[0])
    assert.equal(await governed.verifyEvidence(runs[0].value,credentials[0],ids[0]),false)
    assert.equal(await governed.verifyEvidence(runs[1].value,credentials[1],ids[1]),true)
  } finally {
    if (client) await client.close()
    if (server) await new Promise(resolve => server.close(resolve))
    rmSync(dir,{recursive:true,force:true})
  }
})
