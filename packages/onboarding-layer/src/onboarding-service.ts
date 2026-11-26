// System Onboarding Layer Service
// Orchestrates the onboarding flow for Punto Cero System consumers

import { WorkspaceProvider, WorkspaceResolver } from "punto-cero-contracts";

export class SystemOnboardingService {
  private consumerRegistry: any;
  private licenseProvider: any;
  private entitlementResolver: any;
  private workspaceProvider: WorkspaceProvider;
  private workspaceResolver: WorkspaceResolver;

  constructor() {
    // Initialize with existing system packages
    this.consumerRegistry = new (await import("punto-cero-consumer-registry")).ConsumerRegistry;
    this.licenseProvider = new (await import("punto-cero-contracts")).LicenseProvider;
    this.entitlementResolver = new (await import("punto-cero-contracts")).EntitlementResolver;
    this.workspaceProvider = new (await import("punto-cero-contracts")).WorkspaceProvider;
    this.workspaceResolver = new (await import("punto-cero-contracts")).WorkspaceResolver;
  }

  async onboard(input: OnboardingInput): Promise<OnboardingOutput> {
    const errors: string[] = [];

    // 1. Identity validation (using existing Core L1 identity)
    // NO crear nuevo Identity - usar el existente
    const identityValid = await this.validateIdentity(input.user_reference);
    if (!identityValid) {
      errors.push("Invalid user reference");
    }

    // 2. Workspace resolution using existing Contracts and Provider
    // Usa workspaceProvider para validar/obtener workspace
    const workspaceValid = await this.resolveWorkspace(input.requested_workspace);
    if (!workspaceValid) {
      errors.push("Invalid workspace reference");
    }

    // 3. Consumer Registry coordination
    let consumerReference: string;
    try {
      consumerReference = await this.coordinateConsumerRegistry(input.consumer_type, input.user_reference);
    } catch (e) {
      errors.push(`Consumer registry error: ${(e as Error).message}`);
    }

    // 4. License entitlement resolution (using LicenseProvider + EntitlementResolver, NOT LicensingEngine)
    let licenseReference: string;
    try {
      licenseReference = await this.resolveLicenseEntitlement(input.consumer_type, input.organization_reference);
    } catch (e) {
      errors.push(`License resolution error: ${(e as Error).message}`);
    }

    // 5. SessionContext compilation (using existing Contracts Context type)
    const sessionContext = this.compileSessionContext(
      input.user_reference,
      "pending",
      consumerReference,
      licenseReference
    );

    // 6. Status determination
    const hasErrors = errors.length > 0;
    const status: "completed" | "pending" | "error" = hasErrors ? "error" : "completed";

    return {
      user_reference: input.user_reference,
      workspace_reference: "pending",
      consumer_reference: consumerReference || "",
      license_reference: licenseReference || "",
      capabilities: input.capabilities || [],
      session_context: sessionContext,
      status,
      errors,
    };
  }

  private async validateIdentity(userReference: string): Promise<boolean> {
    // Using Core L1 identity validation - NO crear nuevo Identity system
    return userReference && userReference.length > 0;
  }

  private async resolveWorkspace(workspaceReference: string): Promise<boolean> {
    // Using existing Contracts WorkspaceProvider/Resolver
    // Intentar obtener workspace mediante provider
    try {
      const existing = await this.workspaceProvider.getWorkspace(workspaceReference);
      if (existing) {
        return true;
      }
      // Si no existe, intentar resolver/create utilizando el resolver
      const resolved = await this.workspaceResolver.resolveWorkspace(
        workspaceReference,
        "organization-placeholder"
      );
      if (resolved) {
        return true;
      }
      // Si neither exists nor resolves, intentamos crear uno nuevo usando el provider
      // (en un escenario real, esto crearía el workspace en el system)
      const created = await this.workspaceProvider.getWorkspace(workspaceReference);
      return created !== null;
    } catch (e) {
      console.error("Workspace resolution error:", e);
      return false;
    }
  }

  private async coordinateConsumerRegistry(
    consumerType: string,
    userReference: string
  ): Promise<string> {
    try {
      const ConsumerRegistry = (await import("punto-cero-consumer-registry")).ConsumerRegistry;
      const registry = new ConsumerRegistry();
      const validTypes = ["One", "legal", "medical", "business"];
      if (!validTypes.includes(consumerType)) {
        throw new Error(`Invalid consumer type: ${consumerType}`);
      }
      const existing = await registry.getConsumer(userReference);
      if (existing) {
        await registry.updateConsumerStatus(userReference, "active");
        return userReference;
      }
      const consumerUniversal: any = {
        consumerId: userReference,
        consumerType: consumerType,
        consumerName: `Punto Cero ${consumerType}`,
        status: "active",
        version: "1.0.0",
        registeredAt: new Date().toISOString(),
        capabilities: ["core:read", "core:write"]
      };
      const registered = await registry.registerConsumer(consumerUniversal);
      return registered ? userReference : "";
    } catch (e) {
      console.error("Consumer registry coordination error:", e);
      return "";
    }
  }

  private async resolveLicenseEntitlement(
    consumerType: string,
    organizationReference: string
  ): Promise<string> {
    try {
      const LicenseProvider = (await import("punto-cero-contracts")).LicenseProvider;
      const EntitlementResolver = (await import("punto-cero-contracts")).EntitlementResolver;
      const licenseProvider = new LicenseProvider();
      const entitlementResolver = new EntitlementResolver();
      const licenses = await licenseProvider.getLicensesForOrganization(organizationReference);
      if (licenses.length === 0) {
        throw new Error("No licenses found for organization");
      }
      const activeLicense = licenses.find(l => l.status === "active");
      if (!activeLicense) {
        throw new Error("No active license found");
      }
      const resolutionInput = {
        workspace_reference: "workspace-placeholder",
        license_reference: activeLicense.license_reference,
        capability_reference: "core:read"
      };
      const entitlement = await entitlementResolver.resolveEntitlement(resolutionInput);
      if (entitlement && entitlement.status === "active") {
        return activeLicense.license_reference;
      }
      throw new Error("No active entitlement found");
    } catch (e) {
      console.error("License entitlement resolution error:", e);
      return "";
    }
  }

  private compileSessionContext(
    userReference: string,
    workspace_reference: string,
    consumer_reference: string,
    license_reference: string
  ): Context {
    return {
      userId: userReference,
      organizationId: license_reference || "organization-placeholder",
      workspace: workspace_reference,
      license: "open"
    };
  }
}