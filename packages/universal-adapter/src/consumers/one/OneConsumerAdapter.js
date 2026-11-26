"use strict";
/**
 * @fileoverview Punto Cero One Consumer Adapter (BLOQUE 11B)
 * Context integration foundation: One receives universal context managed by System.
 * No business logic. No vertical integration. Fail-closed.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.OneConsumerAdapter = void 0;
const AdapterRuntimeMapper_1 = require("../../transport/AdapterRuntimeMapper");
class OneConsumerAdapter {
    constructor(client, context) {
        this.context = null;
        this.client = client ?? null;
        if (context !== undefined) {
            this.receiveContext(context);
        }
    }
    validateContext(context) {
        return this.validateContextDetailed(context).accepted;
    }
    validateContextDetailed(context) {
        if (context === null || context === undefined || typeof context !== "object" || Array.isArray(context)) {
            return { accepted: false, status: "Fail Closed", message: "Fail Closed" };
        }
        const c = context;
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
    contextStatus(context) {
        return this.validateContextDetailed(context).message;
    }
    receiveContext(context) {
        const result = this.validateContextDetailed(context);
        if (result.accepted) {
            this.context = context;
        }
        else {
            this.context = null;
        }
        return result;
    }
    setContext(context) {
        return this.receiveContext(context);
    }
    getContext() {
        return this.context;
    }
    hasContext() {
        return this.context !== null;
    }
    clearContext() {
        this.context = null;
    }
    async execute(request) {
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
                error: "Missing context",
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
        const enrichedRequest = {
            ...request,
            payload: {
                ...(request.payload ?? {}),
                context: this.context,
            },
        };
        if (this.client) {
            const runtimeRequest = (0, AdapterRuntimeMapper_1.toRuntimeRequest)(enrichedRequest);
            const runtimeResponse = await this.client.execute(runtimeRequest);
            return (0, AdapterRuntimeMapper_1.toAdapterResponse)(enrichedRequest, runtimeResponse);
        }
        return {
            success: false,
            requestId: request.requestId,
            consumerId: request.consumerId,
            capability: request.capability,
            error: "Runtime Bridge not available",
            authorization: { decision: "denied", reason: "No bridge client configured" },
            timestamp: new Date().toISOString(),
        };
    }
    async validateConsumer(consumerId) {
        return consumerId !== null && consumerId.trim().length > 0;
    }
    getMetadata() {
        return {
            consumerId: "punto-cero-one",
            type: "one",
            version: "0.1.0",
            status: "registered",
        };
    }
    getCapabilities() {
        return ["one.integration", "one.sync", "one.read"];
    }
}
exports.OneConsumerAdapter = OneConsumerAdapter;
