"use strict";
/**
 * @fileoverview Runtime Bridge Client — Punto Cero System (BLOQUE 9C)
 * HTTP client for the Runtime Bridge (Python). Foundation layer.
 * No vertical logic. No business logic.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.RuntimeBridgeClient = void 0;
class RuntimeBridgeClient {
    constructor(config) {
        this.baseUrl = config.baseUrl.replace(/\/$/, '');
        this.timeoutMs = config.timeoutMs ?? 30000;
        this.contractVersion = config.contractVersion ?? '1.0.0';
    }
    async execute(request) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), this.timeoutMs);
        try {
            const res = await fetch(`${this.baseUrl}/runtime/v1/execute`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Contract-Version': this.contractVersion,
                },
                body: JSON.stringify(request),
                signal: controller.signal,
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({ error: 'unknown error' }));
                return {
                    contract_version: this.contractVersion,
                    execution_id: request.request_id,
                    success: false,
                    execution_state: 'error',
                    error: err?.error ?? `HTTP ${res.status}`,
                };
            }
            const data = await res.json();
            return data;
        }
        catch (e) {
            return {
                contract_version: this.contractVersion,
                execution_id: request.request_id,
                success: false,
                execution_state: 'error',
                error: e instanceof Error ? e.message : 'bridge unavailable',
            };
        }
        finally {
            clearTimeout(timer);
        }
    }
    async health() {
        try {
            const res = await fetch(`${this.baseUrl}/runtime/v1/health`, {
                method: 'GET',
                signal: AbortSignal.timeout(this.timeoutMs),
            });
            if (!res.ok)
                return false;
            const data = await res.json();
            return data?.status === 'ok';
        }
        catch {
            return false;
        }
    }
    async version() {
        try {
            const res = await fetch(`${this.baseUrl}/runtime/v1/version`, {
                method: 'GET',
                signal: AbortSignal.timeout(this.timeoutMs),
            });
            if (!res.ok)
                return '';
            const data = await res.json();
            return data?.version ?? '';
        }
        catch {
            return '';
        }
    }
}
exports.RuntimeBridgeClient = RuntimeBridgeClient;
