// System Runtime L2 HTTP composition root

import {
  createRuntimeConsumerEntry,
  type ConsumerInitialContext,
  type ConsumerIntegrationRequest,
  type RuntimeApplicationOperation,
  type RuntimeContextAdmissionPort,
} from 'punto-cero-runtime-application';
import { RuntimeUniversalAdapter } from 'punto-cero-universal-adapter';
import {
  CoreClientImpl,
  type CoreClientConfig,
  type ExecutionRequestWire,
} from 'punto-cero-core-client';
import { CoreExecutionAdapter } from 'punto-cero-runtime-infrastructure';
import * as http from 'http';
import * as process from 'process';
import * as fs from 'node:fs';

interface SystemRuntimeConfig {
  port?: number;
  host?: string;
}

interface RuntimeSystemContext {
  identity: unknown;
  organization: unknown;
  workspace: unknown;
  license: unknown;
}

let universalAdapter:
  | RuntimeUniversalAdapter<unknown, RuntimeSystemContext, unknown>
  | undefined;
let coreClient: CoreClientImpl | undefined;
let server: http.Server;
let readyState: 'healthy' | 'unhealthy' | 'degraded' = 'unhealthy';

function sendJson(
  res: http.ServerResponse,
  status: number,
  body: Record<string, unknown>,
): void {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify({ ...body, timestamp: new Date().toISOString() }));
}

function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    const limit = 1024 * 1024;

    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('request_too_large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        if (text.length === 0) {
          reject(new Error('invalid_json'));
          return;
        }
        const value = JSON.parse(text) as unknown;
        if (typeof value !== 'object' || value === null || Array.isArray(value)) {
          reject(new Error('invalid_json'));
          return;
        }
        resolve(value as Record<string, unknown>);
      } catch {
        reject(new Error('invalid_json'));
      }
    });
    req.on('error', () => reject(new Error('request_read_failed')));
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readPemFile(path: string | undefined, marker: string): boolean {
  if (path === undefined) return false
  try {
    const content = fs.readFileSync(path, 'utf8').trim()
    return content.includes(`BEGIN ${marker}`)
  } catch {
    return false
  }
}

function getCoreConfig(): CoreClientConfig | undefined {
  const endpoint = process.env.CORE_HTTP_ENDPOINT?.trim();
  const coreVersion = process.env.CORE_HTTP_VERSION?.trim();
  const timeout = Number.parseInt(process.env.CORE_HTTP_TIMEOUT ?? '30000', 10);
  const environment = process.env.CORE_HTTP_ENVIRONMENT;
  const allowInsecureLoopback =
    process.env.CORE_HTTP_ALLOW_INSECURE_LOOPBACK === 'true';
  const caFile = process.env.CORE_TLS_CA_FILE?.trim();
  const serverName = process.env.CORE_TLS_SERVER_NAME?.trim();
  const clientCertFile = process.env.CORE_TLS_CLIENT_CERT_FILE?.trim();
  const clientKeyFile = process.env.CORE_TLS_CLIENT_KEY_FILE?.trim();

  if (
    !endpoint
    || !coreVersion
    || !Number.isSafeInteger(timeout)
    || timeout <= 0
  ) {
    return undefined;
  }

  if (environment === 'test') {
    if (!allowInsecureLoopback) return undefined
  } else if (environment === 'production') {
    if (
      !caFile
      || !serverName
      || (clientCertFile !== undefined) !== (clientKeyFile !== undefined)
      || !readPemFile(caFile, 'CERTIFICATE')
      || (clientCertFile !== undefined && !readPemFile(clientCertFile, 'CERTIFICATE'))
      || (clientKeyFile !== undefined && !readPemFile(clientKeyFile, 'PRIVATE KEY'))
    ) {
      return undefined
    }
  } else {
    return undefined
  }

  return {
    endpoint,
    coreVersion,
    timeout,
    transport: 'http',
    environment,
    allowInsecureLoopback,
    connectTimeout: timeout,
    responseTimeout: timeout,
    tls: environment === 'production'
      ? {
          caFile,
          serverName,
          clientCertFile,
          clientKeyFile,
          rejectUnauthorized: true,
        }
      : undefined,
  };
}

async function initializeComposition(): Promise<void> {
  const coreConfig = getCoreConfig();
  if (coreConfig === undefined) {
    universalAdapter = undefined;
    coreClient = undefined;
    readyState = 'degraded';
    return;
  }

  const nextCoreClient = new CoreClientImpl('system-runtime-l2');
  await nextCoreClient.initialize(coreConfig);

  const systemContext: RuntimeSystemContext = {
    identity: {},
    organization: {},
    workspace: {},
    license: {},
  };

  const admission: RuntimeContextAdmissionPort<RuntimeSystemContext, unknown> = {
    admitContext: async (request) => {
      if (request.consumerId.trim().length === 0) {
        return {
          status: 'rejected',
          reason: 'A consumer identity is required',
          resolutions: [],
        };
      }

      return {
        status: 'admitted',
        contextEnvelope: {
          systemContext: {
            identity: request.initialContext.identityId
              ? { identityId: request.initialContext.identityId }
              : {},
            organization: request.initialContext.tenantId
              ? { tenantId: request.initialContext.tenantId }
              : {},
            workspace: request.initialContext.workspaceId
              ? { workspaceId: request.initialContext.workspaceId }
              : {},
            license: request.initialContext.licenseId
              ? { licenseId: request.initialContext.licenseId }
              : {},
          },
        },
        resolutions: [],
      };
    },
  };

  const runtimeEntry = createRuntimeConsumerEntry<unknown, RuntimeSystemContext, unknown>(
    {
      adapters: {
        consumerRegistry: {
          getConsumer: async (consumerId) => {
            throw new Error(`Consumer Registry binding unavailable for ${consumerId}`);
          },
        },
        workspace: {
          resolveWorkspace: async (workspaceId) => {
            throw new Error(`Workspace binding unavailable for ${workspaceId}`);
          },
          getWorkspaceContext: async (workspaceId) => {
            throw new Error(`Workspace binding unavailable for ${workspaceId}`);
          },
        },
        provisioning: {
          resolveWorkspace: async () => ({
            resolved: false,
            reason: 'authority-unavailable',
          }),
        },
        capability: {
          resolveCapability: async (capabilityId) => {
            throw new Error(`Capability binding unavailable for ${capabilityId}`);
          },
        },
        authorization: {
          evaluate: async () => ({
            decision: 'denied',
            reason: 'Authorization binding is governed outside this composition',
          }),
        },
        context: {
          getContextEnvelope: () => ({ systemContext }),
        },
        license: {
          getLicense: async (licenseId) => {
            throw new Error(`License binding unavailable for ${licenseId}`);
          },
        },
        coreExecution: new CoreExecutionAdapter(nextCoreClient),
      },
    },
    admission,
  );

  universalAdapter = new RuntimeUniversalAdapter<
    unknown,
    RuntimeSystemContext,
    unknown
  >(
    {
      initialize: async () => {},
      getMetadata: () => ({
        consumerId: 'system-runtime',
        type: 'system-runtime',
        version: '0.1.0',
        status: 'connected',
      }),
      getCapabilities: () => [],
      getStatus: () => 'connected',
    },
    runtimeEntry,
  );

  await universalAdapter.initialize();
  coreClient = nextCoreClient;
  readyState = 'healthy';
}

async function handleExecuteQuery(
  req: http.IncomingMessage,
  res: http.ServerResponse,
): Promise<void> {
  if (universalAdapter === undefined) {
    sendJson(res, 503, {
      status: 'composition_not_ready',
      message: 'Runtime L2 Core composition is not ready',
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'invalid_request';
    sendJson(res, message === 'request_too_large' ? 413 : 400, {
      status: 'invalid_request',
      message,
    });
    return;
  }

  const requestId = body.requestId;
  const consumerId = body.consumerId;
  const initialContext = body.initialContext;
  const operation = body.operation;

  if (
    typeof requestId !== 'string'
    || requestId.trim().length === 0
    || typeof consumerId !== 'string'
    || consumerId.trim().length === 0
    || !isRecord(initialContext)
    || !isRecord(operation)
  ) {
    sendJson(res, 400, {
      status: 'invalid_request',
      message: 'requestId, consumerId, initialContext, and operation are required',
    });
    return;
  }

  if (operation.kind !== 'core-execution' || !isRecord(operation.request)) {
    sendJson(res, 400, {
      status: 'unsupported_operation',
      message: 'Only core-execution is supported by the HTTP entrypoint',
    });
    return;
  }

  const payload = operation.request.payload;
  if (!isRecord(payload)) {
    sendJson(res, 400, {
      status: 'invalid_request',
      message: 'operation.request.payload is required',
    });
    return;
  }

  const runtimeOperation: RuntimeApplicationOperation = {
    kind: 'core-execution',
    request: {
      requestId: typeof operation.request.requestId === 'string'
        ? operation.request.requestId
        : requestId,
      consumerId,
      timestamp: typeof operation.request.timestamp === 'string'
        ? operation.request.timestamp
        : new Date().toISOString(),
      payload: payload as unknown as ExecutionRequestWire,
    },
  };

  const integrationRequest: ConsumerIntegrationRequest<
    RuntimeApplicationOperation,
    ConsumerInitialContext
  > = {
    requestId,
    consumerId,
    initialContext: initialContext as unknown as ConsumerInitialContext,
    operation: runtimeOperation,
  };

  try {
    const response = await universalAdapter.execute(integrationRequest);
    sendJson(res, 200, {
      status: 'ok',
      data: response as unknown as Record<string, unknown>,
    });
  } catch (error) {
    sendJson(res, 502, {
      status: 'core_execution_failed',
      message: error instanceof Error ? error.message : 'Core execution failed',
    });
  }
}

async function start(config: SystemRuntimeConfig): Promise<void> {
  try {
    await initializeComposition();
  } catch (error) {
    universalAdapter = undefined;
    coreClient = undefined;
    readyState = 'unhealthy';
    console.error(
      'System Runtime L2 Core composition failed:',
      error instanceof Error ? error.message : error,
    );
  }

  const port = config.port
    ?? Number.parseInt(process.env.RUNTIME_PORT ?? process.env.PORT ?? '3456', 10);
  const host = config.host ?? process.env.RUNTIME_HOST ?? '127.0.0.1';

  return new Promise((resolve, reject) => {
    server = http.createServer((req, res) => {
      const url = req.url ?? '/';

      if (req.method === 'GET' && url === '/health/live') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok', timestamp: new Date().toISOString() }));
      } else if (req.method === 'GET' && url === '/health/ready') {
        const statusCode = readyState === 'healthy' ? 200 : 503;
        sendJson(res, statusCode, {
          status: readyState,
          gates: {
            consumerRegistry: false,
            workspaceAdmission: false,
            capabilityValidation: false,
            licenseValidation: false,
            authorization: false,
            trust: false,
            coreEndpoint: coreClient !== undefined,
          },
        });
      } else if (req.method === 'POST' && url === '/runtime/execute') {
        void handleExecuteQuery(req, res);
      } else {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'not_found' }));
      }
    });

    server.listen(port, host, () => {
      console.log(`System Runtime L2 listening on ${host}:${port}`);
      resolve();
    });

    server.on('error', (err) => {
      readyState = 'unhealthy';
      reject(err);
    });
  });
}

async function stop(): Promise<void> {
  if (universalAdapter !== undefined) {
    universalAdapter.shutdown();
    universalAdapter = undefined;
  }
  if (coreClient !== undefined) {
    await coreClient.close();
    coreClient = undefined;
  }

  return new Promise((resolve, reject) => {
    if (server) {
      readyState = 'unhealthy';
      server.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    } else {
      resolve();
    }
  });
}

export { start, stop, readyState };

if (require.main === module) {
  const port = parseInt(process.argv[2], 10) || 3456;
  start({ port })
    .then(() => {
      process.on('SIGTERM', () => {
        void stop().then(() => process.exit(0)).catch(() => process.exit(1));
      });
      process.on('SIGINT', () => {
        void stop().then(() => process.exit(0)).catch(() => process.exit(1));
      });
    })
    .catch((error) => {
      console.error('Failed to start System Runtime L2:', error);
      process.exit(1);
    });
}
