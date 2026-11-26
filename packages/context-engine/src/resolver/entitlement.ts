/**
 * @fileoverview Entitlement Resolver — FASE 6 BLOQUE 4.
 * Resuelve capacidades habilitadas usando contratos neutrales.
 * Fallo-cerrado: si no existe la entitlement, retorna null.
 * NO decide autorización.
 */
import type { Entitlement } from 'punto-cero-contracts';

/** Input for entitlement resolution. */
export interface EntitlementResolverInput {
  workspaceId: string;
  capabilityRequests?: string[];
}

/** Output of entitlement resolution. */
export interface EntitlementResolverOutput {
  entitlement: Entitlement | null;
  error?: string | null;
}

/** Resuelve capacidades disponibles para un workspace. */
export class EntitlementResolver {
  /**
   * Resolve entitlement by workspace reference and capability requests.
   * @param input - Contains workspaceId and optional capability requests.
   * @returns Entitlement if found, null otherwise.
   * Fails closed: returns null if workspaceId is empty or not found.
   * NO decide autorización: solo provee constancia de capacidades habilitadas.
   */
  async resolve(input: EntitlementResolverInput): Promise<EntitlementResolverOutput> {
    if (!input.workspaceId || input.workspaceId.trim() === '') {
      return { entitlement: null, error: 'workspaceId is required' };
    }
    // Structural lookup: in a real implementation, this would query an entitlement provider
    // using the workspaceId and capability requests.
    // For now, return null (no synthetic entitlements).
    return { entitlement: null, error: null };
  }
}