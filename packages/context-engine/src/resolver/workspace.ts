/**
 * @fileoverview Workspace Resolver — FASE 6 BLOQUE 4.
 * Resuelve workspace dentro de una organización usando contratos neutrales.
 * Fallo-cerrado: si no existe el workspace o no pertenece a la organización, retorna null.
 * Sin decisión de permisos, sin asignación de consumers.
 */
import type { WorkspaceContext } from '../models/WorkspaceContext';

/** Input for workspace resolution. */
export interface WorkspaceResolverInput {
  workspaceId: string;
  organizationId: string;
}

/** Output of workspace resolution. */
export interface WorkspaceResolverOutput {
  workspace: WorkspaceContext | null;
  error?: string | null;
}

/** Resuelve un workspace dentro de una organización. */
export class WorkspaceResolver {
  /**
   * Resolve workspace by reference and organization.
   * @param input - Contains workspaceId and organizationId to look up.
   * @returns WorkspaceStructure if found and belongs to the organization, null otherwise.
   * Fails closed: returns null if inputs are empty or workspace doesn't belong to organization.
   */
  async resolve(input: WorkspaceResolverInput): Promise<WorkspaceResolverOutput> {
    if (!input.workspaceId || input.workspaceId.trim() === '') {
      return { workspace: null, error: 'workspaceId is required' };
    }
    if (!input.organizationId || input.organizationId.trim() === '') {
      return { workspace: null, error: 'organizationId is required' };
    }
    // Structural lookup: in a real implementation, this would query a provider
    // and validate that the workspace belongs to the organization.
    // For now, return null (no synthetic workspaces).
    return { workspace: null, error: null };
  }
}