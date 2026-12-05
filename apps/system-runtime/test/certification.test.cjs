const assert = require('node:assert/strict');
const { test } = require('node:test');
const http = require('node:http');

const runtime = require('../dist/main.js');
const {
  initializeRuntimeComposition,
  shutdownRuntimeComposition,
  getRuntimeComposition,
} = require('../dist/runtime-composition.js');
const fixture = require('../../../packages/core-client/test/fixtures/core-execution-result.json');

const TEST_PORT = 39156;

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const serializedBody = body === undefined ? undefined : JSON.stringify(body);
    const headers = serializedBody === undefined
      ? {}
      : {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(serializedBody),
        };
    const req = http.request({
      host: '127.0.0.1',
      port: TEST_PORT,
      method,
      path,
      headers,
    }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolve({
        status: res.statusCode,
        body: JSON.parse(body),
      }));
    });
    req.on('error', reject);
    req.end(serializedBody);
  });
}

function clearCoreEnvironment() {
  delete process.env.CORE_HTTP_ENDPOINT;
  delete process.env.CORE_HTTP_VERSION;
  delete process.env.CORE_HTTP_TIMEOUT;
  delete process.env.CORE_HTTP_ENVIRONMENT;
  delete process.env.CORE_HTTP_ALLOW_INSECURE_LOOPBACK;
  delete process.env.CORE_TLS_CA_FILE;
  delete process.env.CORE_TLS_CLIENT_CERT_FILE;
  delete process.env.CORE_TLS_CLIENT_KEY_FILE;
  delete process.env.CORE_TLS_SERVER_NAME;
}

async function startStubCore() {
  const server = http.createServer((req, res) => {
    req.resume();
    req.on('end', () => {
      if (req.url === '/health/live' && req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'live' }));
        return;
      }

      if (req.url === '/api/v1/ejecutar' && req.method === 'POST') {
        res.writeHead(200, {
          'Content-Type': 'application/json',
          'X-Request-ID': fixture.request.solicitud.referencia,
        });
        res.end(JSON.stringify(fixture.result));
        return;
      }

      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'not_found' }));
    });
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address !== null ? address.port : 0;

  return {
    port,
    close: () => new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    }),
  };
}

test('composition root initializes without false readiness when Core configuration is missing', async () => {
  clearCoreEnvironment();

  const composition = await initializeRuntimeComposition();

  assert.equal(composition.universalAdapter, undefined);
  assert.equal(composition.coreClient, undefined);
  assert.equal(composition.ready, false);
  assert.equal(composition.gates.coreEndpoint, false);
  assert.equal(composition.gates.consumerRegistry, false);
  assert.equal(composition.gates.trust, false);
  assert.equal(getRuntimeComposition().ready, false);

  await shutdownRuntimeComposition();
});

test('production composition rejects missing Runtime trust configuration', async () => {
  clearCoreEnvironment();
  process.env.CORE_HTTP_ENDPOINT = 'https://core.example.com';
  process.env.CORE_HTTP_VERSION = '1';
  process.env.CORE_HTTP_TIMEOUT = '3000';
  process.env.CORE_HTTP_ENVIRONMENT = 'production';

  const composition = await initializeRuntimeComposition();

  assert.equal(composition.universalAdapter, undefined);
  assert.equal(composition.coreClient, undefined);
  assert.equal(composition.ready, false);
  assert.equal(composition.gates.trust, false);
  assert.equal(composition.gates.coreEndpoint, false);

  await shutdownRuntimeComposition();
  clearCoreEnvironment();
});

test('HTTP exposes liveness, readiness and execute through the composition gate', async () => {
  clearCoreEnvironment();
  await runtime.start({ port: TEST_PORT, host: '127.0.0.1' });

  try {
    const live = await request('GET', '/health/live');
    assert.equal(live.status, 200);
    assert.equal(live.body.status, 'ok');

    const ready = await request('GET', '/health/ready');
    assert.equal(ready.status, 503);
    assert.equal(ready.body.status, 'degraded');
    assert.equal(ready.body.gates.coreEndpoint, false);
    assert.equal(ready.body.gates.trust, false);

    const execute = await request('POST', '/runtime/execute', {
      requestId: 'cert-request',
      consumerId: 'consumer-cert',
      initialContext: {
        identityId: 'identity-cert',
        tenantId: 'tenant-cert',
        workspaceId: 'workspace-cert',
        licenseId: 'license-cert',
      },
      operation: {
        kind: 'core-execution',
        request: {
          requestId: 'cert-core-request',
          consumerId: 'consumer-cert',
          timestamp: new Date().toISOString(),
          payload: {
            solicitud: {
              cuerpo: { test: true },
              referencia: 'cert-core-request',
            },
            referencia_consumidor: 'consumer-cert',
            referencia_identidad: 'identity-cert',
            accion: 'certification.test',
            capacidad: 'runtime.certification',
            destinatario: null,
          },
        },
      },
    });
    assert.equal(execute.status, 503);
    assert.equal(execute.body.status, 'composition_not_ready');

    const missing = await request('GET', '/missing');
    assert.equal(missing.status, 404);
  } finally {
    await runtime.stop();
  }
});

test('HTTP execute reaches RuntimeUniversalAdapter and CoreClient through the composition', async () => {
  clearCoreEnvironment();
  const stubCore = await startStubCore();

  process.env.CORE_HTTP_ENDPOINT =
    `http://127.0.0.1:${stubCore.port}/api/v1/ejecutar`;
  process.env.CORE_HTTP_VERSION = '1';
  process.env.CORE_HTTP_TIMEOUT = '3000';
  process.env.CORE_HTTP_ENVIRONMENT = 'test';
  process.env.CORE_HTTP_ALLOW_INSECURE_LOOPBACK = 'true';

  await runtime.start({ port: TEST_PORT, host: '127.0.0.1' });

  try {
    const ready = await request('GET', '/health/ready');
    assert.equal(ready.status, 200);
    assert.equal(ready.body.status, 'healthy');
    assert.equal(ready.body.gates.coreEndpoint, true);

    const execute = await request('POST', '/runtime/execute', {
      requestId: 'e2e-request',
      consumerId: 'fixture-consumer',
      initialContext: {
        identityId: 'fixture-identity',
        tenantId: 'fixture-tenant',
        workspaceId: 'fixture-workspace',
        licenseId: 'fixture-license',
      },
      operation: {
        kind: 'core-execution',
        request: {
          requestId: 'fixture-request',
          consumerId: 'fixture-consumer',
          timestamp: new Date().toISOString(),
          payload: fixture.request,
        },
      },
    });

    assert.equal(execute.status, 200);
    assert.equal(execute.body.status, 'ok');
    assert.equal(execute.body.data.response.kind, 'core-execution');
    assert.equal(
      execute.body.data.response.execution.referencia_ejecucion,
      fixture.result.referencia_ejecucion,
    );
  } finally {
    await runtime.stop();
    await stubCore.close();
    clearCoreEnvironment();
  }
});
