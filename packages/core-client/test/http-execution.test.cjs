const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const http = require('node:http')
const path = require('node:path')
const { test } = require('node:test')

const fixture = require('./fixtures/core-execution-result.json')
const {
  CoreClientExecutionError,
  CoreClientImpl,
  CoreCommunicationModeError,
  CoreHttpConfigurationError,
  CoreHttpCommunication,
  CoreHttpContractError,
  CoreHttpExecutionClient,
  CoreHttpStatusError,
  CoreHttpTransportError,
  CoreWireValidationError,
  InternalCommunication,
} = require('../dist')

const CORE_ROOT = process.env.PUNTO_CERO_CORE_ROOT
  || path.resolve(__dirname, '..', '..', '..', '..', 'punto-cero-system-core')
const requestConfig = (port, timeout = 3000) => ({
  endpoint: `http://127.0.0.1:${port}`,
  coreVersion: '1',
  timeout,
  transport: 'http',
  environment: 'test',
  allowInsecureLoopback: true,
  connectTimeout: timeout,
  responseTimeout: timeout,
})

function waitForExit(child) {
  if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve()
  return new Promise((resolve) => child.once('exit', resolve))
}

async function startCoreHost(t, delayMs = 0) {
  const env = {
    ...process.env,
    PYTHONDONTWRITEBYTECODE: '1',
    PYTHONPATH: [CORE_ROOT, path.join(CORE_ROOT, 'core')]
      .join(path.delimiter),
  }
  const child = spawn(
    'python',
    ['-u', '-m', 'core.http_host.tests.serve_fixture', '--port', '0', '--delay-ms', String(delayMs)],
    { cwd: CORE_ROOT, env, windowsHide: true },
  )
  let output = ''
  child.stdout.setEncoding('utf8')
  child.stderr.setEncoding('utf8')
  child.stdout.on('data', (chunk) => { output += chunk })
  child.stderr.on('data', (chunk) => { output += chunk })
  t.after(async () => {
    if (child.exitCode !== null || child.signalCode !== null) return
    const exited = waitForExit(child)
    child.kill()
    await exited
  })

  const port = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`Core host startup timed out: ${output}`)), 10000)
    child.on('error', (error) => {
      clearTimeout(timeout)
      reject(error)
    })
    child.on('exit', (code) => {
      clearTimeout(timeout)
      reject(new Error(`Core host exited during startup (${code}): ${output}`))
    })
    child.stdout.on('data', (chunk) => {
      const match = output.match(/READY (\d+)/)
      if (match) {
        clearTimeout(timeout)
        resolve(Number(match[1]))
      }
    })
  })

  return { port, child, getOutput: () => output }
}

async function startCoreRuntimeHost(t) {
  const env = {
    ...process.env,
    PYTHONDONTWRITEBYTECODE: '1',
    PYTHONPATH: [CORE_ROOT, path.join(CORE_ROOT, 'core')]
      .join(path.delimiter),
    CORE_HTTP_ENABLE_INSECURE_LOOPBACK: '1',
    CORE_HTTP_HOST: '127.0.0.1',
    CORE_HTTP_PORT: '0',
  }
  const child = spawn('python', ['-u', '-m', 'core.http_host'], {
    cwd: CORE_ROOT,
    env,
    windowsHide: true,
  })
  let output = ''
  child.stdout.setEncoding('utf8')
  child.stderr.setEncoding('utf8')
  child.stdout.on('data', (chunk) => { output += chunk })
  child.stderr.on('data', (chunk) => { output += chunk })
  t.after(async () => {
    if (child.exitCode !== null || child.signalCode !== null) return
    const exited = waitForExit(child)
    child.kill()
    await exited
  })

  const port = await new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error(`CoreRuntime host startup timed out: ${output}`)),
      10000,
    )
    child.on('error', (error) => {
      clearTimeout(timeout)
      reject(error)
    })
    child.on('exit', (code) => {
      clearTimeout(timeout)
      reject(new Error(`CoreRuntime host exited during startup (${code}): ${output}`))
    })
    child.stdout.on('data', () => {
      const match = output.match(/Core local test host listening on 127\.0\.0\.1:(\d+)/)
      if (match) {
        clearTimeout(timeout)
        resolve(Number(match[1]))
      }
    })
  })

  return { port, child, getOutput: () => output }
}

async function startStub(status, responseBody, contentType = 'application/json') {
  const server = http.createServer((request, response) => {
    request.resume()
    request.on('end', () => {
      response.writeHead(status, {
        'Content-Type': contentType,
        'Content-Length': Buffer.byteLength(responseBody),
        'X-Request-ID': fixture.request.solicitud.referencia,
      })
      response.end(responseBody)
    })
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  return {
    port,
    close: () => new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve())
    }),
  }
}

test('starts the real CoreRuntime host and completes TypeScript → HTTP → Python → TypeScript', async (t) => {
  const host = await startCoreHost(t)
  const live = await fetch(`http://127.0.0.1:${host.port}/health/live`)
  assert.equal(live.status, 200)

  const client = new CoreHttpExecutionClient(requestConfig(host.port))
  const result = await client.execute(fixture.request)
  assert.deepEqual(result, fixture.result)
  assert.match(host.getOutput(), /CORE_EXECUTED fixture-request/)
})

test('CoreClientImpl selects HTTP communication and executes through the real CoreRuntime', async (t) => {
  const host = await startCoreRuntimeHost(t)
  const config = requestConfig(host.port)
  const client = new CoreClientImpl('a7.4-e2e', config)
  const request = {
    solicitud: {
      cuerpo: { test: 'a7.4-core-client-e2e' },
      referencia: 'a7.4-core-client-e2e',
    },
    referencia_consumidor: 'unregistered-a7.4-consumer',
    referencia_identidad: 'unregistered-a7.4-identity',
    accion: 'a7.4.unregistered-action',
    capacidad: 'a7.4.unregistered-capability',
    destinatario: null,
  }

  await client.initialize(config)
  assert.equal(client.getStatus(), 'connected')
  const result = await client.executeCore(request)
  assert.equal(result.referencia_ejecucion, request.solicitud.referencia)
  assert.equal(result.admision.outcome, 'admitted')
  assert.equal(result.consumo.outcome, 'unknown')
  assert.equal(result.detencion, 'consumer_registry')
  assert.equal(result.identidad, null)
  assert.equal(result.decision, null)
  assert.equal(result.constancias.length, 3)
  assert.match(host.getOutput(), /Core local test host listening on 127\.0\.0\.1:/)

  await client.close()
  assert.equal(client.getStatus(), 'disconnected')
})

test('internal transport supports executeCore for development without real Core L1', async () => {
  const communication = new InternalCommunication()
  const config = {
    endpoint: 'http://core-l1:8080',
    coreVersion: '1',
    timeout: 3000,
    transport: 'internal',
  }
  const client = new CoreClientImpl('legacy-simulation', config)
  await client.initialize(config)

  const genericResponse = await communication.send({
    id: 'legacy-id',
    operation: 'legacy-operation',
    context: {},
    payload: {},
  })
  assert.equal(genericResponse.success, true)

  const result = await client.executeCore(fixture.request)
  assert.equal(result.admision.outcome, 'rejected')
  assert.equal(result.referencia_ejecucion, fixture.request.solicitud.referencia)
})

test('fails explicitly when HTTP is requested without the local test opt-in', async () => {
  const client = new CoreClientImpl('misconfigured-http')
  const config = {
    endpoint: 'http://127.0.0.1:8765',
    coreVersion: '1',
    timeout: 100,
    transport: 'http',
  }

  await assert.rejects(client.initialize(config), CoreHttpConfigurationError)
  assert.equal(client.getStatus(), 'disconnected')
  await assert.rejects(
    client.executeCore(fixture.request),
    (error) => error instanceof CoreClientExecutionError
      && error.code === 'NOT_CONNECTED',
  )
})

test('production rejects insecure HTTP and loopback endpoints', async () => {
  assert.throws(
    () => new CoreHttpExecutionClient({
      endpoint: 'http://core.example.com',
      coreVersion: '1',
      timeout: 3000,
      transport: 'http',
      environment: 'production',
    }),
    (error) => error instanceof CoreHttpConfigurationError
      && /requires HTTPS/.test(error.message),
  )

  assert.throws(
    () => new CoreHttpExecutionClient({
      endpoint: 'https://127.0.0.1',
      coreVersion: '1',
      timeout: 3000,
      transport: 'http',
      environment: 'production',
    }),
    (error) => error instanceof CoreHttpConfigurationError
      && /loopback/.test(error.message),
  )
})

test('production requires CA trust and explicit server name', () => {
  assert.throws(
    () => new CoreHttpExecutionClient({
      endpoint: 'https://core.example.com',
      coreVersion: '1',
      timeout: 3000,
      transport: 'http',
      environment: 'production',
      tls: {
        serverName: 'core.example.com',
        rejectUnauthorized: true,
      },
    }),
    (error) => error instanceof CoreHttpConfigurationError
      && /CA trust source/.test(error.message),
  )

  assert.throws(
    () => new CoreHttpExecutionClient({
      endpoint: 'https://core.example.com',
      coreVersion: '1',
      timeout: 3000,
      transport: 'http',
      environment: 'production',
      tls: {
        ca: '-----BEGIN CERTIFICATE-----\\nVALID-TEST-CA\\n-----END CERTIFICATE-----',
        rejectUnauthorized: true,
      },
    }),
    (error) => error instanceof CoreHttpConfigurationError
      && /server name/.test(error.message),
  )
})

test('production accepts HTTPS with TLS server identity configuration', () => {
  const client = new CoreHttpExecutionClient({
    endpoint: 'https://core.example.com',
    coreVersion: '1',
    timeout: 3000,
    transport: 'http',
    environment: 'production',
    tls: {
      ca: '-----BEGIN CERTIFICATE-----\\nVALID-TEST-CA\\n-----END CERTIFICATE-----',
      serverName: 'core.example.com',
      rejectUnauthorized: true,
    },
  })

  assert.equal(client instanceof CoreHttpExecutionClient, true)
})

test('production rejects incomplete mTLS configuration', () => {
  assert.throws(
    () => new CoreHttpExecutionClient({
      endpoint: 'https://core.example.com',
      coreVersion: '1',
      timeout: 3000,
      transport: 'http',
      environment: 'production',
      tls: {
        ca: '-----BEGIN CERTIFICATE-----\\nVALID-TEST-CA\\n-----END CERTIFICATE-----',
        serverName: 'core.example.com',
        clientCertFile: '/tmp/runtime-client.pem',
        rejectUnauthorized: true,
      },
    }),
    (error) => error instanceof CoreHttpConfigurationError
      && /both client certificate and client key/.test(error.message),
  )
})

test('production accepts complete mTLS configuration metadata', () => {
  const client = new CoreHttpExecutionClient({
    endpoint: 'https://core.example.com',
    coreVersion: '1',
    timeout: 3000,
    transport: 'http',
    environment: 'production',
    tls: {
      ca: '-----BEGIN CERTIFICATE-----\nVALID-TEST-CA\n-----END CERTIFICATE-----',
      serverName: 'core.example.com',
      clientCert: '-----BEGIN CERTIFICATE-----\nVALID-TEST-CERT\n-----END CERTIFICATE-----',
      clientKey: '-----BEGIN PRIVATE KEY-----\nVALID-TEST-KEY\n-----END PRIVATE KEY-----',
      rejectUnauthorized: true,
    },
  })

  assert.equal(client instanceof CoreHttpExecutionClient, true)
})

test('production rejects disabled TLS certificate verification', () => {
  assert.throws(
    () => new CoreHttpExecutionClient({
      endpoint: 'https://core.example.com',
      coreVersion: '1',
      timeout: 3000,
      transport: 'http',
      environment: 'production',
      tls: {
        ca: '-----BEGIN CERTIFICATE-----\nVALID-TEST-CA\n-----END CERTIFICATE-----',
        serverName: 'core.example.com',
        rejectUnauthorized: false,
      },
    }),
    (error) => error instanceof CoreHttpConfigurationError
      && /verify TLS certificates/.test(error.message),
  )
})

test('does not reinterpret generic Request as an official Core ExecutionRequest', async () => {
  const communication = new CoreHttpCommunication(
    new CoreHttpExecutionClient(requestConfig(8765)),
  )

  await assert.rejects(
    communication.send({
      id: 'legacy-id',
      operation: 'legacy-operation',
      context: {},
      payload: {},
    }),
    CoreCommunicationModeError,
  )
})

test('does not fall back when the selected HTTP transport cannot connect', async (t) => {
  const host = await startCoreRuntimeHost(t)
  const stopped = waitForExit(host.child)
  host.child.kill()
  await stopped
  const config = requestConfig(host.port, 500)
  const client = new CoreClientImpl('http-connection-failure')

  await assert.rejects(
    client.initialize(config),
    (error) => error instanceof CoreHttpTransportError
      && error.kind === 'connection',
  )
  assert.equal(client.getStatus(), 'disconnected')
  await assert.rejects(
    client.executeCore(fixture.request),
    (error) => error instanceof CoreClientExecutionError
      && error.code === 'NOT_CONNECTED',
  )
})

test('rejects request data that cannot satisfy the HTTP contract before sending', async (t) => {
  const host = await startCoreHost(t)
  const client = new CoreHttpExecutionClient(requestConfig(host.port))

  await assert.rejects(
    client.execute({ ...fixture.request, accion: null }),
    CoreWireValidationError,
  )
  await assert.rejects(
    client.execute({
      ...fixture.request,
      solicitud: { ...fixture.request.solicitud, referencia: 'bad\nid' },
    }),
    CoreWireValidationError,
  )
  assert.doesNotMatch(host.getOutput(), /CORE_EXECUTED/)
})

test('reports HTTP status failures separately from Core results', async (t) => {
  const stub = await startStub(503, '{"status":"unavailable"}', 'application/problem+json')
  t.after(() => stub.close())
  const client = new CoreHttpExecutionClient(requestConfig(stub.port))

  await assert.rejects(
    client.execute(fixture.request),
    (error) => error instanceof CoreHttpStatusError
      && error.status === 503
      && error.sendState === 'outcome-unknown',
  )

  const invalidRequestStub = await startStub(400, '{"status":"invalid"}', 'application/problem+json')
  t.after(() => invalidRequestStub.close())
  const invalidRequestClient = new CoreHttpExecutionClient(requestConfig(invalidRequestStub.port))
  await assert.rejects(
    invalidRequestClient.execute(fixture.request),
    (error) => error instanceof CoreHttpStatusError
      && error.status === 400
      && error.sendState === 'not-sent',
  )
})

test('rejects malformed success responses as contract failures', async (t) => {
  const stub = await startStub(200, '{"not":"an execution result"}')
  t.after(() => stub.close())
  const client = new CoreHttpExecutionClient(requestConfig(stub.port))

  await assert.rejects(
    client.execute(fixture.request),
    (error) => error instanceof CoreHttpContractError
      && error.requestId === fixture.request.solicitud.referencia,
  )
})

test('classifies timeout as an uncertain transport outcome without retrying', async (t) => {
  const host = await startCoreHost(t, 150)
  const client = new CoreHttpExecutionClient(requestConfig(host.port, 25))

  await assert.rejects(
    client.execute(fixture.request),
    (error) => error instanceof CoreHttpTransportError
      && error.kind === 'timeout'
      && error.sendState === 'outcome-unknown',
  )
  await new Promise((resolve) => setTimeout(resolve, 200))
  assert.match(host.getOutput(), /CORE_EXECUTED fixture-request/)
})

test('classifies a refused connection without converting it into a Core determination', async (t) => {
  const host = await startCoreHost(t)
  const stopped = waitForExit(host.child)
  host.child.kill()
  await stopped
  const client = new CoreHttpExecutionClient(requestConfig(host.port, 500))

  await assert.rejects(
    client.execute(fixture.request),
    (error) => error instanceof CoreHttpTransportError
      && error.kind === 'connection'
      && error.sendState === 'outcome-unknown',
  )
})
