/**
 * @fileoverview License Resolver — FASE 6 BLOQUE 4.
 * Resuelve licencia organizacional usando contratos neutrales.
 * Fallo-cerrado: si no existe la licencia, retorna null.
 * NO decide acceso ni autorización.
 */
import type { LicenseReference } from 'punto-cero-contracts';

/** Input for license resolution. */
export interface LicenseResolverInput {
  organizationId: string;
  licensePlan?: string;
}

/** Output of license resolution. */
export interface LicenseResolverOutput {
  license: LicenseReference | null;
  error?: string | null;
}

/** Resuelve la licencia organizacional. */
export class LicenseResolver {
  /**
   * Resolve organization license by organization reference.
   * @param input - Contains organizationId to look up.
   * @returns LicenseReference if found, null otherwise.
   * Fails closed: returns null if organizationId is empty or not found.
   * NO decide acceso: solo provee constancia de licencia.
   */
  async resolve(input: LicenseResolverInput): Promise<LicenseResolverOutput> {
    if (!input.organizationId || input.organizationId.trim() === '') {
      return { license: null, error: 'organizationId is required' };
    }
    // Structural lookup: in a real implementation, this would query a license provider.
    // For now, return null (no synthetic licenses).
    return { license: null, error: null };
  }
}