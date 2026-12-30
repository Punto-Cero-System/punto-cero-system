const assert = require('node:assert/strict');
const { test } = require('node:test');
const http = require('node:http');
const fs = require('node:fs');

const runtime = require('../dist/main.js');
const {
  initializeRuntimeComposition,
  shutdownRuntimeComposition,
  getRuntimeComposition,
  getRuntimeCoreConfig,
} = require('../dist/runtime-composition.js');
const fixture = require('../../../packages/core-client/test/fixtures/core-execution-result.json');
const { createConsumerTrustRepository } = require('punto-cero-runtime-infrastructure');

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
  delete process.env.CORE_BRIDGE_URL;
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

test('production Core configuration requires CA, server name and paired client credentials', (t) => {
  t.mock.method(fs, 'readFileSync', () => 'BEGIN CERTIFICATE\nBEGIN PRIVATE KEY');
  const base = {
    CORE_HTTP_ENDPOINT: 'https://core.example.com',
    CORE_BRIDGE_URL: 'https://core.example.com',
    CORE_HTTP_VERSION: '1',
    CORE_HTTP_ENVIRONMENT: 'production',
    CORE_TLS_CA_FILE: 'ca.pem',
    CORE_TLS_SERVER_NAME: 'core.example.com',
  };
  try {
    for (const changes of [
      { CORE_TLS_CA_FILE: undefined },
      { CORE_TLS_SERVER_NAME: undefined },
      { CORE_TLS_CLIENT_CERT_FILE: 'client.pem' },
      { CORE_TLS_CLIENT_KEY_FILE: 'key.pem' },
    ]) {
      clearCoreEnvironment();
      for (const [key, value] of Object.entries({ ...base, ...changes })) {
        if (value !== undefined) process.env[key] = value;
      }
      assert.equal(getRuntimeCoreConfig(), undefined);
    }

    clearCoreEnvironment();
    Object.assign(process.env, base, {
      CORE_TLS_CLIENT_CERT_FILE: 'client.pem',
      CORE_TLS_CLIENT_KEY_FILE: 'key.pem',
    });
    assert.equal(getRuntimeCoreConfig()?.tls?.rejectUnauthorized, true);
    process.env.CORE_BRIDGE_URL = 'https://other.example.com';
    assert.equal(getRuntimeCoreConfig(), undefined);
    delete process.env.CORE_BRIDGE_URL;
    assert.equal(getRuntimeCoreConfig(), undefined);
  } finally {
    clearCoreEnvironment();
  }
});

test('composition with a trust repository does not enable runtime trust', async () => {
  clearCoreEnvironment();
  const stubCore = await startStubCore();
  process.env.CORE_HTTP_ENDPOINT = `http://127.0.0.1:${stubCore.port}/api/v1/ejecutar`;
  process.env.CORE_HTTP_VERSION = '1';
  process.env.CORE_HTTP_TIMEOUT = '3000';
  process.env.CORE_HTTP_ENVIRONMENT = 'test';
  process.env.CORE_HTTP_ALLOW_INSECURE_LOOPBACK = 'true';
  try {
    const composition = await initializeRuntimeComposition();
    assert.equal(composition.ready, false);
    assert.equal(composition.gates.trust, false);
  } finally {
    await shutdownRuntimeComposition();
    await stubCore.close();
    clearCoreEnvironment();
  }
});

test('HTTP stays degraded and rejects execute while consumer trust is unavailable', async () => {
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
      principalReference: 'principal-cert',
      credentialReference: 'credential-cert',
      integrationMetadata: {
        integrationVersion: '1',
        source: 'certification',
      },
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

test('HTTP execute fails closed before trust lookup when Core evidence is unavailable', async () => {
  clearCoreEnvironment();
  const stubCore = await startStubCore();

  process.env.CORE_HTTP_ENDPOINT =
    `http://127.0.0.1:${stubCore.port}/api/v1/ejecutar`;
  process.env.CORE_HTTP_VERSION = '1';
  process.env.CORE_HTTP_TIMEOUT = '3000';
  process.env.CORE_HTTP_ENVIRONMENT = 'test';
  process.env.CORE_HTTP_ALLOW_INSECURE_LOOPBACK = 'true';

  const repositoryPrototype = Object.getPrototypeOf(createConsumerTrustRepository());
  const originalLookup = repositoryPrototype.getConsumerByReference;
  const references = [];
  repositoryPrototype.getConsumerByReference = function (reference) {
    references.push(reference);
    return originalLookup.call(this, reference);
  };
  try {
    await runtime.start({ port: TEST_PORT, host: '127.0.0.1' });
    const ready = await request('GET', '/health/ready');
    assert.equal(ready.status, 503);
    assert.equal(ready.body.status, 'degraded');
    assert.equal(ready.body.gates.coreEndpoint, false);
    assert.equal(ready.body.gates.consumerRegistry, false);
    assert.equal(ready.body.gates.capabilityValidation, false);
    assert.equal(ready.body.gates.trust, false);

    const oversized = await request('POST', '/runtime/execute', { data: 'x'.repeat(1024 * 1024) });
    assert.equal(oversized.status, 413);
    assert.equal(oversized.body.message, 'request_too_large');

    const invalidRequest = await request('POST', '/runtime/execute', {
      requestId: 'invalid-request',
      consumerId: 'fixture-consumer',
      initialContext: {},
      operation: {
        kind: 'core-execution',
        request: {
          requestId: 'invalid-core-request',
          consumerId: 'fixture-consumer',
          timestamp: new Date().toISOString(),
          payload: fixture.request,
        },
      },
    });
    assert.equal(invalidRequest.status, 400);
    assert.equal(invalidRequest.body.status, 'invalid_request');

    const execute = await request('POST', '/runtime/execute', {
      requestId: 'e2e-request',
      consumerId: 'fixture-consumer',
      principalReference: 'principal-fixture',
      credentialReference: 'credential-fixture',
      identityReference: 'identity-fixture',
      contextReference: 'context-fixture',
      integrationMetadata: {
        integrationVersion: '1',
        source: 'certification',
        correlationReference: 'e2e-request',
      },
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

    assert.equal(execute.status, 503);
    assert.equal(execute.body.status, 'consumer_trust_unavailable');
    assert.deepEqual(references, []);
  } finally {
    repositoryPrototype.getConsumerByReference = originalLookup;
    await runtime.stop();
    await stubCore.close();
    clearCoreEnvironment();
  }
});

test('a registered consumer ID alone cannot establish trust', async () => {
  const { UnavailableConsumerTrustValidator } = require('../dist/adapters/UnavailableConsumerTrustValidator.js');
  const validator = new UnavailableConsumerTrustValidator({ get: id => ({ id }) });
  await assert.rejects(validator.validate({ credentialReference: 'punto-cero-runtime' }),
    { code: 'unavailable' });
});

test('CLI stays live and shuts down on SIGTERM', { timeout: 10000 }, async t => {
  const { spawn } = require('node:child_process');
  const { once } = require('node:events');
  clearCoreEnvironment();
  const child = spawn(process.execPath, [require.resolve('../dist/main.js'), '39157'], {
    env: { ...process.env, RUNTIME_HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => { if (child.exitCode === null) child.kill('SIGKILL'); });
  const exited = once(child, 'exit');
  await Promise.race([once(child.stdout, 'data'), exited]);
  const live = await fetch('http://127.0.0.1:39157/health/live');
  assert.equal(live.status, 200);
  assert.equal((await live.json()).status, 'ok');
  child.kill('SIGTERM');
  assert.deepEqual(await exited, [0, null]);
});
