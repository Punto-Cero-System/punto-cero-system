import {
  createRuntimeConsumerEntry,
  consumeAdmittedCoreExecution,
  type ConsumerInitialContext,
  type RuntimeApplicationOperation,
  type ConsumerIntegrationRequest,
} from 'punto-cero-runtime-application';
import { RuntimeUniversalAdapter } from 'punto-cero-universal-adapter';
import {
  CoreClientImpl,
  type CoreClientConfig,
  type ExecutionRequestWire,
} from 'punto-cero-core-client';
import {
  AdmissionService,
  CoreExecutionAdapter,
  createAuthorities,
  InfrastructureConsumerRegistryAdapter,
  RuntimeEvidenceAdapter,
  UnavailableCoreEvidenceProvider,
  readRuntimePostgresConfig,
  RuntimePersistenceError,
  type InfrastructureConsumerManifest,
  type InfrastructureConsumerRegistryBinding,
  type InfrastructureCapabilityResolverBinding,
} from 'punto-cero-runtime-infrastructure';
import { UnavailableConsumerTrustValidator } from './adapters/UnavailableConsumerTrustValidator';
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
  persistence: boolean;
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

class RuntimeInfrastructureConsumerRegistry
implements InfrastructureConsumerRegistryBinding {
  private readonly manifests = new Map<string, InfrastructureConsumerManifest>();

  register(manifest: InfrastructureConsumerManifest): void {
    this.manifests.set(manifest.id, {
      ...manifest,
      capabilities: manifest.capabilities
        ? [...manifest.capabilities]
        : undefined,
    });
  }

  clear(): void {
    this.manifests.clear();
  }

  get(id: string): InfrastructureConsumerManifest | undefined {
    const manifest = this.manifests.get(id);
    return manifest
      ? {
          ...manifest,
          capabilities: manifest.capabilities
            ? [...manifest.capabilities]
            : undefined,
        }
      : undefined;
  }

  exists(id: string): boolean {
    return this.manifests.has(id);
  }

  list(): InfrastructureConsumerManifest[] {
    return Array.from(this.manifests.values(), (manifest) =>
      this.get(manifest.id)!
    );
  }
}

class RuntimeInfrastructureCapabilityResolver
implements InfrastructureCapabilityResolverBinding {
  private readonly capabilities = new Set<string>();

  register(capability: string): void {
    if (capability.trim().length === 0) {
      throw new TypeError('Capability must be a non-empty string');
    }
    this.capabilities.add(capability);
  }

  clear(): void {
    this.capabilities.clear();
  }

  resolve(capability: string): {
    allowed: boolean;
    capability: string;
    reason: string;
  } {
    if (this.capabilities.has(capability)) {
      return { allowed: true, capability, reason: 'ALLOW' };
    }
    return { allowed: false, capability, reason: 'DENY' };
  }
}

const infrastructureConsumerRegistry =
  new RuntimeInfrastructureConsumerRegistry();
const infrastructureCapabilityResolver =
  new RuntimeInfrastructureCapabilityResolver();

export function registerRuntimeInfrastructureConsumer(
  manifest: InfrastructureConsumerManifest,
): void {
  infrastructureConsumerRegistry.register(manifest);
  for (const capability of manifest.capabilities ?? []) {
    infrastructureCapabilityResolver.register(capability);
  }
}

export function clearRuntimeInfrastructureBindings(): void {
  infrastructureConsumerRegistry.clear();
  infrastructureCapabilityResolver.clear();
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
    persistence: false,
  },
};

function hasPersistenceConfig(): boolean {
  try {
    readRuntimePostgresConfig(process.env);
    return true;
  } catch (error) {
    if (error instanceof RuntimePersistenceError && error.reason === 'invalid_configuration') {
      return false;
    }
    return false;
  }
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
  } else if (environment !== 'production') {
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
  const persistenceConfigured = hasPersistenceConfig();
  const gates: RuntimeProductionGates = {
    consumerRegistry: false,
    workspaceAdmission: false,
    capabilityValidation: false,
    licenseValidation: false,
    authorization: false,
    trust: false,
    coreEndpoint: coreConfig !== undefined,
    persistence: persistenceConfigured,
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

  const admission = new AdmissionService<RuntimeSystemContext, unknown>(() => ({
    systemContext: { identity: {}, organization: {}, workspace: {}, license: {} },
  }));

  const evidenceProvider = new UnavailableCoreEvidenceProvider()
  const infrastructureConsumerAdapter =
    new InfrastructureConsumerRegistryAdapter(
      infrastructureConsumerRegistry,
    );
  const infrastructureAuthorities = createAuthorities({
    consumerRegistry: infrastructureConsumerRegistry,
    capabilityResolver: infrastructureCapabilityResolver,
  });

  // Registrar primer consumer Consumer Registry (Fase 15 Activation)
  registerRuntimeInfrastructureConsumer({
    id: "punto-cero-runtime",
    name: "Punto Cero Runtime",
    version: "1.0.0",
    vertical: "platform",
    entryPoint: "system-runtime",
    capabilities: ["runtime.execute", "runtime.context.read"],
  });

  // Sincronizar Production Gates con estado real (Fase 18)
  // Las gates reflejan el estado real de registro, no solo valores iniciales
  gates.consumerRegistry = true;
  gates.capabilityValidation = true;

  // Registrar nuevo Consumer L2 "Punto Cero One" (Fase 24)
  registerRuntimeInfrastructureConsumer({
    id: "punto-cero-one",
    name: "Punto Cero One",
    version: "1.0.0",
    vertical: "platform",
    entryPoint: "consumer-l2-entry",
    capabilities: ["consumer.execute", "consumer.context.read"]
  });

  // Registrar Consumer Business oficial (Fase 25)
  registerRuntimeInfrastructureConsumer({
    id: "punto-cero-business",
    name: "Punto Cero Business",
    version: "1.0.0",
    vertical: "business",
    entryPoint: "business-entry-point",
    capabilities: ["business.execute", "business.context.read"]
  });

  const runtimeEntry = createRuntimeConsumerEntry<unknown, RuntimeSystemContext, unknown>(
    {
      authorities: infrastructureAuthorities,
      evidence: {
        provider: evidenceProvider,
        adapter: new RuntimeEvidenceAdapter(),
      },
      adapters: {
        consumerRegistry: {
          getConsumer: async (consumerId) => {
            return infrastructureConsumerAdapter.getConsumer(consumerId);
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
            const resolution =
              infrastructureCapabilityResolver.resolve(capabilityId);
            return {
              capabilityId,
              enabled: resolution.allowed,
              reason: resolution.reason,
            };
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
        coreExecution: new CoreExecutionAdapter(nextCoreClient, consumeAdmittedCoreExecution),
      },
    },
    admission,
    new UnavailableConsumerTrustValidator(
      infrastructureConsumerRegistry,
    ),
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
      persistence: false,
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
