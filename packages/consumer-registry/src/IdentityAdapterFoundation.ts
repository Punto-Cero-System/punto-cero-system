// @fileoverview Identity adapter foundation.
// The System Core must receive an already-authenticated identity reference from
// an external provider. This file defines the neutral boundary contracts only.

export interface IdentityRecord {
  identityId: string;
  identityReference: string;
  status: 'active' | 'inactive' | 'suspended' | 'revoked';
  source: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExternalIdentity {
  provider: string;
  subject: string;
  email?: string;
  claims?: Record<string, unknown>;
}

export interface SystemIdentityReference {
  identityId: string;
  identityReference: string;
  source: string;
}

export interface IdentityContext {
  identityId: string;
  identityReference: string;
  provider: string;
  authenticatedAt: string;
  source: string;
}

export interface IdentityRepository {
  findByReference(reference: string): Promise<IdentityRecord | null>;
  exists(reference: string): Promise<boolean>;
}

export interface ExternalIdentityProvider {
  /** Resolve an external identity from a token or identifier. */
  resolveExternalIdentity(externalToken: string): ExternalIdentity;
  /** Validate that the external token has a minimally acceptable structure. */
  validateExternalToken(externalToken: string): { valid: boolean; reason?: string };
}

export interface IdentityMapper {
  /** Map an external identity into a Core identity reference. */
  mapExternalToSystem(externalIdentity: ExternalIdentity): SystemIdentityReference;
  /** Validate that the mapped identity has all required fields. */
  validateMappedIdentity(reference: SystemIdentityReference): boolean;
}

export interface IdentityContextBuilder {
  /** Build an identity context from a resolved system identity reference. */
  buildIdentityContext(reference: SystemIdentityReference): IdentityContext;
  /** Validate that the identity context has all required data. */
  validateIdentityContext(context: IdentityContext): { valid: boolean; errors: string[] };
}