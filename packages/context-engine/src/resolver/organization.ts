/**
 * @fileoverview Organization Resolver — FASE 6 BLOQUE 4.
 * Resuelve organización desde OrganizationProvider usando contratos neutrales.
 * Fallo-cerrado: si no existe la organización, retorna null.
 * Sin lógica de permisos, sin decisión de licencias.
 */
import type { OrganizationContext } from '../models/OrganizationContext';

/** Input for organization resolution. */
export interface OrganizationResolverInput {
  organizationId: string;
}

/** Output of organization resolution. */
export interface OrganizationResolverOutput {
  organization: OrganizationContext | null;
  error?: string | null;
}

/** Resuelve una organización por su referencia. */
export class OrganizationResolver {
  /**
   * Resolve organization by reference.
   * @param input - Contains organizationId to look up.
   * @returns OrganizationStructure if found, null otherwise.
   * Fails closed: returns null if organizationId is empty or not found.
   */
  async resolve(input: OrganizationResolverInput): Promise<OrganizationResolverOutput> {
    if (!input.organizationId || input.organizationId.trim() === '') {
      return { organization: null, error: 'organizationId is required' };
    }
    // Structural lookup: in a real implementation, this would query a provider.
    // For now, return null (no synthetic organizations).
    return { organization: null, error: null };
  }
}