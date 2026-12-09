import type {
  CapabilityResolution,
  VerifiedConsumerPrincipal,
} from "punto-cero-runtime-contracts";

type InfrastructureAuthorityResult<TResolution> =
  | {
      status: "resolved";
      resolution: TResolution;
    }
  | {
      status: "unavailable";
      reason: "authority-unavailable";
    };

export interface InfrastructureConsumerManifest {
  id: string;
  name: string;
  version: string;
  vertical: string;
  entryPoint: string;
  capabilities?: string[];
}

export interface InfrastructureConsumerRegistryBinding {
  get(id: string): InfrastructureConsumerManifest | undefined;
  exists(id: string): boolean;
  list(): InfrastructureConsumerManifest[];
}

export class InfrastructureConsumerRegistryAdapter {
  constructor(
    private readonly registry: InfrastructureConsumerRegistryBinding,
  ) {}

  async getConsumer(
    consumerId: string,
  ): Promise<{
    consumerId: string;
    status: "active" | "inactive" | "pending" | "deprecated";
    resolved: boolean;
    reason?: string;
  }> {
    const manifest = this.registry.get(consumerId);
    if (!manifest) {
      return {
        consumerId,
        status: "pending",
        resolved: false,
        reason: "CONSUMER_NOT_REGISTERED",
      };
    }

    return {
      consumerId,
      status: "active",
      resolved: true,
    };
  }
}

export class InfrastructureConsumerTrustAuthority {
  constructor(
    private readonly registry: InfrastructureConsumerRegistryBinding,
  ) {}

  async validate(request: {
    requestId: string;
    credentialReference: string;
  }): Promise<InfrastructureAuthorityResult<VerifiedConsumerPrincipal>> {
    void request.requestId;
    const manifest = this.registry.get(request.credentialReference);
    if (!manifest) {
      return {
        status: "resolved",
        resolution: {
          consumerId: request.credentialReference,
          trustStatus: "untrusted",
          scopes: [],
          capabilities: [],
          externalReference: request.credentialReference,
        },
      };
    }

    return {
      status: "resolved",
      resolution: {
        consumerId: manifest.id,
        trustStatus: "trusted",
        scopes: ["runtime.execute"],
        capabilities: [...(manifest.capabilities ?? [])],
        externalReference: manifest.id,
      },
    };
  }
}

export interface InfrastructureCapabilityResolverBinding {
  resolve(capability: string): {
    allowed: boolean;
    capability: string;
    reason: string;
  };
}

export class InfrastructureCapabilityAuthority {
  constructor(
    private readonly resolver: InfrastructureCapabilityResolverBinding,
  ) {}

  resolve(request: {
    requestId: string;
    capabilityId: string;
  }): Promise<InfrastructureAuthorityResult<CapabilityResolution>> {
    void request.requestId;
    const resolution = this.resolver.resolve(request.capabilityId);
    return Promise.resolve({
      status: "resolved",
      resolution: {
        capabilityId: resolution.capability,
        enabled: resolution.allowed,
        reason: resolution.reason,
      },
    });
  }
}
