import {
  createRuntimeConsumerEntry,
  type ConsumerInitialContext,
  type RuntimeContextAdmissionPort,
  type RuntimeApplicationOperation,
  type ConsumerIntegrationRequest,
} from 'punto-cero-runtime-application';
import { RuntimeUniversalAdapter } from 'punto-cero-universal-adapter';
import {
  CoreClientImpl,
  type CoreClientConfig,
  type ExecutionRequestWire,
} from 'punto-cero-core-client';
import { CoreExecutionAdapter } from 'punto-cero-runtime-infrastructure';
import * as fs from 'node:fs';

interface RuntimeSystemContext {
  identity: unknown;
  organization: unknown;
  workspace: unknown;
  license: unknown;
}

interface RuntimeProductionGates {
  consumerRegistry: boolean;
  workspaceAdmission: boolean;
  capabilityValidation: boolean;
  licenseValidation: boolean;
  authorization: boolean;
  trust: boolean;
  coreEndpoint: boolean;
}

export interface RuntimeComposition {
  universalAdapter: RuntimeUniversalAdapter<
    unknown,
    RuntimeSystemContext,
    unknown
  > | undefined;
  coreClient: CoreClientImpl | undefined;
  ready: boolean;
  gates: RuntimeProductionGates;
}

let composition: RuntimeComposition = {
  universalAdapter: undefined,
  coreClient: undefined,
  ready: false,
  gates: {
    consumerRegistry: false,
    workspaceAdmission: false,
    capabilityValidation: false,
    licenseValidation: false,
    authorization: false,
    trust: false,
    coreEndpoint: false,
  },
};

function readPemFile(path: string | undefined, marker: string): boolean {
  if (path === undefined) return false
  try {
    const content = fs.readFileSync(path, 'utf8').trim()
    return content.includes(`BEGIN ${marker}`)
  } catch {
    return false
  }
}

export function getRuntimeCoreConfig(): CoreClientConfig | undefined {
  const endpoint = process.env.CORE_HTTP_ENDPOINT?.trim();
  const coreVersion = process.env.CORE_HTTP_VERSION?.trim();
  const timeout = Number.parseInt(
    process.env.CORE_HTTP_TIMEOUT ?? '30000',
    10,
  );
  const environment = process.env.CORE_HTTP_ENVIRONMENT;
  const allowInsecureLoopback =
    process.env.CORE_HTTP_ALLOW_INSECURE_LOOPBACK === 'true';
  const caFile = process.env.CORE_TLS_CA_FILE?.trim();
  const serverName = process.env.CORE_TLS_SERVER_NAME?.trim();
  const clientCertFile = process.env.CORE_TLS_CLIENT_CERT_FILE?.trim();
  const clientKeyFile = process.env.CORE_TLS_CLIENT_KEY_FILE?.trim();

  if (
    environment === 'production'
    && (
      !caFile
      || !serverName
      || (clientCertFile !== undefined) !== (clientKeyFile !== undefined)
    )
  ) {
    return undefined;
  }

  if (environment === 'production') {
    if (!readPemFile(caFile, 'CERTIFICATE')) return undefined
    if (clientCertFile !== undefined && !readPemFile(clientCertFile, 'CERTIFICATE')) return undefined
    if (clientKeyFile !== undefined && !readPemFile(clientKeyFile, 'PRIVATE KEY')) return undefined
  }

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

export async function initializeRuntimeComposition(): Promise<RuntimeComposition> {
  const coreConfig = getRuntimeCoreConfig();
  const productionTrustReady =
    coreConfig?.environment === 'production'
    && coreConfig.tls?.caFile !== undefined
    && coreConfig.tls.serverName !== undefined
    && (
      (coreConfig.tls.clientCertFile === undefined
        && coreConfig.tls.clientKeyFile === undefined)
      || (
        coreConfig.tls.clientCertFile !== undefined
        && coreConfig.tls.clientKeyFile !== undefined
      )
    )
  const gates: RuntimeProductionGates = {
    consumerRegistry: false,
    workspaceAdmission: false,
    capabilityValidation: false,
    licenseValidation: false,
    authorization: false,
    trust: productionTrustReady,
    coreEndpoint: coreConfig !== undefined,
  };

  if (coreConfig === undefined) {
    composition = {
      universalAdapter: undefined,
      coreClient: undefined,
      ready: false,
      gates,
    };
    return composition;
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

  const consumerAdapter = {
    initialize: async () => {},
    getMetadata: () => ({
      consumerId: 'system-runtime',
      type: 'system-runtime',
      version: '0.1.0',
      status: 'connected' as const,
    }),
    getCapabilities: () => [],
    getStatus: () => 'connected' as const,
  };

  const universalAdapter =
    new RuntimeUniversalAdapter<unknown, RuntimeSystemContext, unknown>(
      consumerAdapter,
      runtimeEntry,
    );

  await universalAdapter.initialize();

  composition = {
    universalAdapter,
    coreClient: nextCoreClient,
    ready: false,
    gates: {
      ...gates,
      coreEndpoint: true,
    },
  };

  return composition;
}

export function getRuntimeComposition(): RuntimeComposition {
  return composition;
}

export async function shutdownRuntimeComposition(): Promise<void> {
  if (composition.universalAdapter !== undefined) {
    composition.universalAdapter.shutdown();
  }
  if (composition.coreClient !== undefined) {
    await composition.coreClient.close();
  }
  composition = {
    universalAdapter: undefined,
    coreClient: undefined,
    ready: false,
    gates: {
      consumerRegistry: false,
      workspaceAdmission: false,
      capabilityValidation: false,
      licenseValidation: false,
      authorization: false,
      trust: false,
      coreEndpoint: false,
    },
  };
}

export type {
  RuntimeSystemContext,
  RuntimeProductionGates,
  ConsumerInitialContext,
  ConsumerIntegrationRequest,
  RuntimeApplicationOperation,
  ExecutionRequestWire,
};
