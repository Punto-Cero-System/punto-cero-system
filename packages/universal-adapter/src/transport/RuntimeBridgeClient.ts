/**\n * @fileoverview Runtime Bridge Client — Punto Cero System (BLOQUE 9C)\n * Client conceptual para comunicaci├│n con el Runtime Bridge.\n * Tecnología agn├│stica: no asume HTTP, gRPC, eventos o mensajería.\n * No l├│gica vertical, l├│gica de negocio.\n * Versi├│n: 0.1.0\n * Estado: Foundation - conceptual client only\n */\n\nimport { RuntimeRequest, RuntimeResponse } from 'punto-cero-runtime-contracts';\n\nexport interface RuntimeBridgeClientConfig {\n  correlationId?: string;\n  contractVersion?: string;\n}\n\n/**\n * Bridge transport envelope. RuntimeRequest stays the canonical Core request;\n * this mapper adds the bridge correlation reference without changing its data.\n */\ninterface BridgeRequest extends RuntimeRequest {\n  execution_reference: string;\n}\n\nfunction toBridgeRequest(request: RuntimeRequest): BridgeRequest {\n  return {\n    ...request,\n    // The request ID is the existing stable correlation key for this execution.\n    execution_reference: request.request_id,\n  };\n}\n\nexport class RuntimeBridgeClient {\n  private readonly correlationId: string;\n  private readonly contractVersion: string;\n\n  constructor(config: RuntimeBridgeClientConfig) {\n    this.correlationId = config.correlationId ?? 'default-correlation';\n    this.contractVersion = config.contractVersion ?? '1.0.0';\n  }\n\n  /**\n   * Ejecuta una solicitud al Runtime Bridge.\n   * Este es un método conceptual; la implementaci├│n transportual real\nexcede el alcance de este foundation layer.\n   * El caller debe proveer un mecanismo de transporte seg├║n su arquitectura.\n   */\n  async execute(request: RuntimeRequest): Promise<RuntimeResponse> {\n    // No-op conceptual: el RuntimeRequest permanece como la solicitud Canonical Core.\n    // La implementaci├│n transportual real (HTTP, gRPC, eventos, etc.)\nexcede el scope de este layer.\n    return {\n      contract_version: this.contractVersion,\n      execution_id: request.request_id,\n      success: true,\n      execution_state: 'accepted',\n      context: undefined,\n      authorization: { decision: 'allowed' as const, reason: 'Transport agnostic - execution accepted by framework' },\n    } as RuntimeResponse;\n  }\n\n  /**\n   * Verifica la salud del Runtime Bridge.\n   * Implementaci├│n conceptual que regresa true por defecto.\n   * La verificaci├│n transportual real excede el scope foundation.\n   */\n  async health(): Promise<boolean> {\n    // Health check conceptual - retorna true por defecto.\n    // La verificaci├│n transportual real excede el scope foundation.\n    return true;\n  }\n\n  /**\n   * Obtiene la versi├│n del Runtime Bridge.\n   * Implementaci├│n conceptual que retorna la versi├│n por defecto.\n   * La obtenci├│n de versi├│n real excede el scope foundation.\n   */\n  async version(): Promise<string> {\n    // Version conceptual - retorna la versi├│n por defecto.\n    // La obtenci├│n de versi├│n real excede el scope foundation.\n    return this.contractVersion;\n  }\n}
﻿/**
 * @fileoverview Runtime Bridge Client — Punto Cero System (BLOQUE 9C)
 * HTTP client for the Runtime Bridge (Python). Foundation layer.
 * No vertical logic. No business logic.
 */

import { RuntimeRequest, RuntimeResponse } from 'punto-cero-runtime-contracts';

export interface RuntimeBridgeClientConfig {
  baseUrl: string;
  timeoutMs?: number;
  contractVersion?: string;
}

/**
 * Bridge transport envelope. RuntimeRequest stays the canonical Core request;
 * this mapper adds the bridge correlation reference without changing its data.
 */
interface BridgeRequest extends RuntimeRequest {
  execution_reference: string;
}

function toBridgeRequest(request: RuntimeRequest): BridgeRequest {
  return {
    ...request,
    // The request ID is the existing stable correlation key for this execution.
    execution_reference: request.request_id,
  };
}

export class RuntimeBridgeClient {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly contractVersion: string;

  constructor(config: RuntimeBridgeClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.timeoutMs = config.timeoutMs ?? 30000;
    this.contractVersion = config.contractVersion ?? '1.0.0';
  }

  async execute(request: RuntimeRequest): Promise<RuntimeResponse> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await fetch(`${this.baseUrl}/runtime/v1/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Contract-Version': this.contractVersion,
        },
        body: JSON.stringify(toBridgeRequest(request)),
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
        } as RuntimeResponse;
      }
      const data = await res.json();
      return data as RuntimeResponse;
    } catch (e) {
      return {
        contract_version: this.contractVersion,
        execution_id: request.request_id,
        success: false,
        execution_state: 'error',
        error: e instanceof Error ? e.message : 'bridge unavailable',
      } as RuntimeResponse;
    } finally {
      clearTimeout(timer);
    }
  }

  async health(): Promise<boolean> {
    try {
      const res = await fetch(`${this.baseUrl}/runtime/v1/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!res.ok) return false;
      const data = await res.json();
      return data?.status === 'ok';
    } catch {
      return false;
    }
  }

  async version(): Promise<string> {
    try {
      const res = await fetch(`${this.baseUrl}/runtime/v1/version`, {
        method: 'GET',
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!res.ok) return '';
      const data = await res.json();
      return data?.version ?? '';
    } catch {
      return '';
    }
  }
}
