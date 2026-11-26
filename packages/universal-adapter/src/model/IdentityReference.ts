// IdentityReference - Reference structure for authenticated identity transport between System Core components.
// Transports identity, organization, workspace, consumer and capability information
// without performing authentication. Only consumes authorization approved by AuthorizationEngine.

/**
 * IdentityReference - Carries authenticated identity context through the system.
 * 
 * Properties:
 * - identityId: Unique identifier for the identity (authenticated)
 * - organizationId: Associated organization identifier
 * - workspaceId: Associated workspace identifier
 * - consumerId: Associated consumer identifier
 * - capabilities: Available capabilities for the consumer
 * - license: License reference under which the system is operating
 * - context: Additional context information
 */
export interface IdentityReference {
  identityId: string;
  organizationId: string;
  workspaceId: string;
  consumerId: string;
  capabilities: readonly string[];
  license: {
    license_reference: string;
    status: string;
    capability_references: readonly string[];
  };
  context: Record<string, unknown>;
}

/** IdentityReferenceFactory - Creates IdentityReference from resolved context. */
export class IdentityReferenceFactory {
  /** Creates an IdentityReference from an identity and context. */
  static createFromContext(
    identityId: string,
    organizationId: string,
    workspaceId: string,
    consumerId: string,
    capabilities: readonly string[],
    license: { license_reference: string; status: string; capability_references: readonly string[] },
    context: Record<string, unknown> = {}
  ): IdentityReference {
    return {
      identityId,
      organizationId,
      workspaceId,
      consumerId,
      capabilities,
      license,
      context,
    };
  }
}