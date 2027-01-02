import { InFlightByKey } from './execution-capacity';
import { governedAuthorities, governedEvidence, currentAdmission } from './governed-authorities';
import type { ConsumerProofAuthority } from './consumer-proof';
import { RequestConsumerTrustAuthority, RequestConsumerTrustValidator } from './consumer-proof-context';
import { createOneSessionResolution, verifierReady, readOneVerifierCredential } from './one-session-resolution';
import { requireCoreConsumerProof } from './consumer-proof-context';
import { requireExecutionSession } from './execution-session';
import { governedCore } from './governed-core';
import { openPersistence } from './postgres';
import { createRuntimeConsumerEntryWithPersistence } from 'punto-cero-runtime-application/dist/composition/createRuntimeConsumerEntry';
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
  governed?: ReturnType<typeof governedCore>;
  resolveOneSession?: ReturnType<typeof createOneSessionResolution>;
  verifierReady?: () => Promise<boolean>;
  consumerProofAuthority?: ConsumerProofAuthority;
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

let database: ReturnType<typeof openPersistence> | undefined;

export function productionReady(gates: RuntimeProductionGates): boolean {
  return gates.consumerRegistry && gates.workspaceAdmission && gates.capabilityValidation
    && gates.licenseValidation && gates.authorization && gates.trust
    && gates.coreEndpoint && gates.persistence;
}

const readinessFlight = new InFlightByKey<RuntimeComposition, RuntimeComposition>();

export function refreshReadiness(): Promise<RuntimeComposition> {
  const current = composition;
  const currentDatabase = database;
  return readinessFlight.run(current, async () => {
    const results = await Promise.allSettled([
      currentDatabase?.verify(), current.governed?.ready(), current.verifierReady?.(),
    ]);
    const [persistent, reachable, sessions] = results.map(result => result.status === 'fulfilled' && result.value === true);
    current.gates.persistence = persistent === true;
    current.gates.coreEndpoint = reachable === true && current.coreClient?.status === 'connected';
    if (process.env.CORE_HTTP_ENVIRONMENT === 'production') {
      const available = sessions === true && current.gates.coreEndpoint && !!current.resolveOneSession && !!current.consumerProofAuthority
      current.gates.consumerRegistry = available && current.gates.persistence
      current.gates.trust = current.gates.consumerRegistry
      current.gates.workspaceAdmission = available
      current.gates.capabilityValidation = available
      current.gates.licenseValidation = available
      current.gates.authorization = available
    }
    current.ready = current === composition && current.universalAdapter !== undefined
      && current.coreClient?.status === 'connected'
      && process.env.CORE_HTTP_ENVIRONMENT === 'production'
      && productionReady(current.gates);
    return current;
  });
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
      || !clientCertFile
      || !clientKeyFile
      || allowInsecureLoopback
      || !process.env.CORE_BRIDGE_URL
    )
  ) {
    return undefined;
  }

  if (environment === 'production' || environment === 'development') {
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
  } else if (environment === 'development') {
    if (!/^https:\/\/127\.0\.0\.1:\d+(?:\/api\/v1\/ejecutar|\/)?$/.test(endpoint) || allowInsecureLoopback ||
        !clientCertFile || !clientKeyFile || !serverName || !process.env.CORE_BRIDGE_URL) return undefined
  } else if (environment !== 'production') {
    return undefined
  }

  if (environment === 'production') {
    try {
      const execution = new URL(endpoint);
      const bridge = new URL(process.env.CORE_BRIDGE_URL!);
      if (coreVersion !== '1' || execution.protocol !== 'https:'
        || bridge.protocol !== 'https:' || execution.origin !== bridge.origin
        || execution.username || execution.password || execution.search || execution.hash
        || bridge.username || bridge.password || bridge.search || bridge.hash
        || bridge.pathname !== '/'
        || !['/', '/api/v1/ejecutar'].includes(execution.pathname)) return undefined;
    } catch {
      return undefined;
    }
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
    tls: environment !== 'test'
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
  await shutdownRuntimeComposition();
  const coreConfig = getRuntimeCoreConfig();
  try {
    database = openPersistence(process.env);
  } catch {
    database = undefined;
  }
  const gates: RuntimeProductionGates = {
    consumerRegistry: false,
    workspaceAdmission: false,
    capabilityValidation: false,
    licenseValidation: false,
    authorization: false,
    trust: false,
    coreEndpoint: false,
    persistence: await database?.verify() ?? false,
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

  const governed = process.env.CORE_BRIDGE_URL
    ? governedCore(coreConfig, process.env.CORE_BRIDGE_URL) : undefined;
  const nextCoreClient = new CoreClientImpl('system-runtime-l2');
  await nextCoreClient.initialize(coreConfig);

  const systemContext: RuntimeSystemContext = {
    identity: {},
    organization: {},
    workspace: {},
    license: {},
  };

  const useGovernedAuthorities = coreConfig.environment === 'production' || !!database?.consumerProofAuthority;
  const admission = new AdmissionService<RuntimeSystemContext, unknown>(() => {
    if (!useGovernedAuthorities) return { systemContext };
    const r = currentAdmission();
    return { systemContext: {identity: r.principalReference,
      organization: { id: r.organizationReference, tenant: r.tenantReference },
      workspace: r.workspaceReference, license: r.licenseReference} };
  });

  const evidenceProvider = new UnavailableCoreEvidenceProvider()
  const infrastructureConsumerAdapter =
    new InfrastructureConsumerRegistryAdapter(
      infrastructureConsumerRegistry,
    );
  // Registry membership cannot authenticate credentials or grant entitlements.
  const infrastructureAuthorities = createAuthorities();
  const consumerProofAuthority = database?.consumerProofAuthority;
  const authorities = consumerProofAuthority
    ? { ...infrastructureAuthorities, consumerTrust: new RequestConsumerTrustAuthority() }
    : infrastructureAuthorities;

  // Registrar primer consumer Consumer Registry (Fase 15 Activation)
  registerRuntimeInfrastructureConsumer({
    id: "punto-cero-runtime",
    name: "Punto Cero Runtime",
    version: "1.0.0",
    vertical: "platform",
    entryPoint: "system-runtime",
    capabilities: ["runtime.execute", "runtime.context.read"],
  });

  // Local manifests describe consumers but cannot certify production authorities.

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

  const createEntry = database ? createRuntimeConsumerEntryWithPersistence : createRuntimeConsumerEntry;
  const runtimeEntry = createEntry<unknown, RuntimeSystemContext, unknown>(
    {
      authorities: useGovernedAuthorities ? governedAuthorities : authorities,
      evidence: useGovernedAuthorities ? governedEvidence : {
        provider: evidenceProvider,
        adapter: new RuntimeEvidenceAdapter(),
      },
      adapters: {
        consumerRegistry: {
          getConsumer: async (consumerId) => {
            if (!useGovernedAuthorities) return infrastructureConsumerAdapter.getConsumer(consumerId);
            if (consumerId !== currentAdmission().consumerId) throw new Error('Consumer mismatch');
            return {consumerId, status: 'active', resolved: true};
          },
        },
        workspace: {
          resolveWorkspace: async (workspaceId) => {
            if (currentAdmission().workspaceReference !== workspaceId) throw new Error('Workspace mismatch');
            return { workspaceId, resolved: true };
          },
          getWorkspaceContext: async (workspaceId) => {
            const r = currentAdmission();
            if (r.workspaceReference !== workspaceId) throw new Error('Workspace mismatch');
            return { workspaceId, organizationId: r.organizationReference, tenantId: r.tenantReference };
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
            if (useGovernedAuthorities) return {capabilityId, enabled: currentAdmission().capabilityReference === capabilityId};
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
          evaluate: async ({context, capability, resource}) => {
            const r = currentAdmission();
            if (context.contextId !== r.admissionReference || context.identityId !== r.principalReference ||
                context.tenantId !== r.tenantReference || context.consumerId !== r.consumerId ||
                context.workspaceId !== r.workspaceReference || capability !== r.capabilityReference ||
                resource !== r.policyReference) return {decision: 'denied', reason: 'Admission scope mismatch'};
            return {decision: 'allowed', reason: r.policyReference};
          },
        },
        context: {
          getContextEnvelope: () => ({ systemContext }),
        },
        license: {
          getLicense: async (licenseId) => {
            if (currentAdmission().licenseReference !== licenseId) throw new Error('License mismatch');
            return {licenseId, active: true, state: 'active'};
          },
        },
        coreExecution: new CoreExecutionAdapter({
          async executeCore(request) {
            if (!governed) throw new Error('Governed Core unavailable');
            const session = requireExecutionSession(request);
            const result = await nextCoreClient.executeCore(request, session, requireCoreConsumerProof(request, session));
            if (!await governed.verifyEvidence(result, session.authorization, session.requestId)) {
              throw new Error('Core evidence unavailable');
            }
            return result;
          },
        }, request =>
          composition.coreClient === nextCoreClient && composition.ready
          && productionReady(composition.gates) && consumeAdmittedCoreExecution(request)),
      },
    },
    admission,
    consumerProofAuthority ? new RequestConsumerTrustValidator() : new UnavailableConsumerTrustValidator(),
    database?.port,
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
  const verifierCredential = readOneVerifierCredential(process.env);
  const origin = process.env.ONE_SESSION_VERIFIER_ORIGIN;

  composition = {
    universalAdapter,
    coreClient: nextCoreClient,
    ready: false,
    governed,
    consumerProofAuthority,
    verifierReady: coreConfig.environment === "production" && origin && verifierCredential
      ? () => verifierReady(origin, verifierCredential) : undefined,
    resolveOneSession: governed && process.env.ONE_SESSION_VERIFIER_ORIGIN &&
      /^https:\/\/[^/?#@\s]+\/?$/.test(process.env.ONE_SESSION_VERIFIER_ORIGIN) &&
      verifierCredential
      ? createOneSessionResolution(process.env.ONE_SESSION_VERIFIER_ORIGIN,
          verifierCredential, governed.canonicalIdentity)
      : undefined,
    gates,
  };

  return refreshReadiness();
}

export function getRuntimeComposition(): RuntimeComposition {
  return composition;
}

export async function shutdownRuntimeComposition(): Promise<void> {
  await database?.close();
  database = undefined;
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
