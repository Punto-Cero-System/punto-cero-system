/**
 * @fileoverview Punto Cero One Consumer Adapter (BLOQUE 11B)
 * Context integration foundation: One receives universal context managed by System.
 * No business logic. No vertical integration. Fail-closed.
 */

import { AdapterRequest, AdapterResponse } from "../../models/AdapterModels";
import { RuntimeBridgeClient } from "../../transport/RuntimeBridgeClient";
import { toRuntimeRequest, toAdapterResponse } from "../../transport/AdapterRuntimeMapper";
import { DefaultConsumerRegistry } from "punto-cero-consumer-registry";

export interface ContextValidationResult {
  accepted: boolean;
  status: "Context accepted" | "DENY" | "Fail Closed";
  reason?: string;
  message: string;
}

export class OneConsumerAdapter {
  private client: RuntimeBridgeClient | null;
  private registry: DefaultConsumerRegistry | null;
  private context: unknown = null;

  constructor(client?: RuntimeBridgeClient, registry?: DefaultConsumerRegistry, context?: unknown) {
    this.client = client ?? null;
    this.registry = registry ?? null;
    if (context !== undefined) {
      this.receiveContext(context);
    }
  }

  validateContext(context: unknown): boolean {
    return this.validateContextDetailed(context).accepted;
  }

  validateContextDetailed(context: unknown): ContextValidationResult {
    if (context === null || context === undefined || typeof context !== "object" || Array.isArray(context)) {
      return { accepted: false, status: "Fail Closed", message: "Fail Closed" };
    }

    const c = context as Record<string, unknown>;

    if (!c.identity) {
      return { accepted: false, status: "DENY", reason: "Missing identity context", message: "DENY\nMissing identity context" };
    }
    if (!c.workspace) {
      return { accepted: false, status: "DENY", reason: "Missing workspace context", message: "DENY\nMissing workspace context" };
    }
    if (!c.license) {
      return { accepted: false, status: "DENY", reason: "Missing license context", message: "DENY\nMissing license context" };
    }

    return { accepted: true, status: "Context accepted", message: "Context accepted" };
  }

  contextStatus(context: unknown): string {
    return this.validateContextDetailed(context).message;
  }

  evaluateIdentityContext(context: unknown): { decision: "ALLOW" | "DENY"; reason: string; status: string } {
    if (context === null || context === undefined || typeof context !== "object" || Array.isArray(context)) {
      return { decision: "DENY", reason: "Fail Closed", status: "Fail Closed" };
    }

    const c = context as Record<string, unknown>;
    const identity = c.identity as Record<string, unknown> | undefined;

    if (!identity) {
      return { decision: "DENY", reason: "Missing identity context", status: "DENY" };
    }

    const identityId = identity.identityId ?? identity.id ?? identity.entity_id;
    if (!identityId || String(identityId).trim() === "") {
      return { decision: "DENY", reason: "User not registered", status: "DENY" };
    }

    const status = identity.status;
    if (status && status !== "active" && status !== "pending") {
      return { decision: "DENY", reason: "User not registered", status: "DENY" };
    }

    if (c.consumer && String(c.consumer) !== "punto-cero-one") {
      return { decision: "DENY", reason: "Context incompatible", status: "DENY" };
    }

    if (c.vertical && !["one", "One"].includes(String(c.vertical))) {
      return { decision: "DENY", reason: "Context incompatible", status: "DENY" };
    }

    return { decision: "ALLOW", reason: "Identity context accepted", status: "ALLOW" };
  }

  identityContextStatus(context: unknown): string {
    const result = this.evaluateIdentityContext(context);
    if (result.status === "Fail Closed") return "Fail Closed";
    return result.decision;
  }

  private readonly oneCapabilities = new Set<string>([
    "one.community.read",
    "one.community.publish",
    "one.content.share",
    "one.profile.manage",
    "one.integration",
    "one.sync",
    "one.read",
  ]);

  validateCapabilityDetailed(consumer: string, capability: string, context: unknown): { decision: "ALLOW" | "DENY" | "Fail Closed"; reason: string; status: string } {
    if (context === null || context === undefined || typeof context !== "object" || Array.isArray(context)) {
      return { decision: "Fail Closed", reason: "Fail Closed", status: "Fail Closed" };
    }

    const c = context as Record<string, unknown>;

    if (!c.identity) {
      return { decision: "DENY", reason: "Missing identity context", status: "DENY" };
    }

    if (consumer !== "punto-cero-one") {
      return { decision: "DENY", reason: "Otro consumidor usando capability One", status: "DENY" };
    }

    if (!capability || !this.oneCapabilities.has(capability)) {
      return { decision: "DENY", reason: "Capability not registered", status: "DENY" };
    }

    if (!this.validateContext(c)) {
      return { decision: "Fail Closed", reason: "Fail Closed", status: "Fail Closed" };
    }

    return { decision: "ALLOW", reason: "Capability authorized", status: "ALLOW" };
  }

  capabilityRuntimeStatus(consumer: string, capability: string, context: unknown): string {
    return this.validateCapabilityDetailed(consumer, capability, context).decision === "Fail Closed"
      ? "Fail Closed"
      : this.validateCapabilityDetailed(consumer, capability, context).decision;
  }

  receiveContext(context: unknown): ContextValidationResult {
    const result = this.validateContextDetailed(context);
    if (result.accepted) {
      this.context = context;
    } else {
      this.context = null;
    }
    return result;
  }

  setContext(context: unknown): ContextValidationResult {
    return this.receiveContext(context);
  }

  getContext(): unknown {
    return this.context;
  }

  hasContext(): boolean {
    return this.context !== null;
  }

  async isRegistered(): Promise<boolean> {
    if (!this.registry) return true;
    const consumer = await this.registry.getConsumer("punto-cero-one");
    return !!consumer;
  }

  async validateRegistration(): Promise<boolean> {
    return this.isRegistered();
  }

  clearContext(): void {
    this.context = null;
  }

  validateCapability(capability: string): boolean {
    return typeof capability === "string" && capability.trim().length > 0;
  }

  async executeCapability(request: AdapterRequest): Promise<AdapterResponse> {
    return this.execute(request);
  }

  async execute(request: AdapterRequest): Promise<AdapterResponse> {
    if (request.context !== undefined) {
      const result = this.receiveContext(request.context);
      if (!result.accepted) {
        return {
          success: false,
          requestId: request.requestId,
          consumerId: request.consumerId,
          capability: request.capability,
          error: result.reason ?? result.status,
          authorization: { decision: "denied", reason: result.reason ?? result.status },
          timestamp: new Date().toISOString(),
        };
      }
    }

    if (!this.hasContext()) {
      return {
        success: false,
        requestId: request.requestId,
        consumerId: request.consumerId,
        capability: request.capability,
        error: "Fail Closed",
        authorization: { decision: "denied", reason: "Missing context" },
        timestamp: new Date().toISOString(),
      };
    }

    if (request.consumerType !== "One") {
      return {
        success: false,
        requestId: request.requestId,
        consumerId: request.consumerId,
        capability: request.capability,
        error: "Invalid consumer type for One adapter",
        authorization: { decision: "denied", reason: "Invalid consumer type" },
        timestamp: new Date().toISOString(),
      };
    }

    if (this.registry) {
      const registered = await this.registry.getConsumer("punto-cero-one");
      if (!registered) {
        return {
          success: false,
          requestId: request.requestId,
          consumerId: request.consumerId,
          capability: request.capability,
          error: "Consumer not registered",
          authorization: { decision: "denied", reason: "Consumer not registered" },
          timestamp: new Date().toISOString(),
        };
      }
    }

    if (!request.contextId || request.contextId.trim().length === 0) {
      return {
        success: false,
        requestId: request.requestId,
        consumerId: request.consumerId,
        capability: request.capability,
        error: "Context validation failed",
        authorization: { decision: "denied", reason: "Invalid context" },
        timestamp: new Date().toISOString(),
      };
    }

    const enrichedRequest: AdapterRequest = {
      ...request,
      payload: {
        ...(request.payload ?? {}),
        context: this.context,
      },
    };

    if (this.client) {
      const runtimeRequest = toRuntimeRequest(enrichedRequest);
      const runtimeResponse = await this.client.execute(runtimeRequest);
      return toAdapterResponse(enrichedRequest, runtimeResponse);
    }

    return {
      success: false,
      requestId: request.requestId,
      consumerId: request.consumerId,
      capability: request.capability,
      error: "Fail Closed\nRuntime unavailable",
      authorization: { decision: "denied", reason: "No bridge client configured" },
      timestamp: new Date().toISOString(),
    };
  }

  async validateConsumer(consumerId: string): Promise<boolean> {
    return consumerId !== null && consumerId.trim().length > 0;
  }

  getMetadata(): { consumerId: string; type: string; version: string; status: string } {
    return {
      consumerId: "punto-cero-one",
      type: "one",
      version: "0.1.0",
      status: "registered",
    };
  }

  getCapabilities(): string[] {
    return ["one.integration", "one.sync", "one.read"];
  }
}
