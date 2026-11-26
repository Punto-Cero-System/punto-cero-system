/**
 * @fileoverview Identity Universal Model
 * Reference-only identity data. Authentication and persistence live elsewhere.
 */

export type IdentityUniversalStatus = 'active' | 'inactive' | 'pending' | 'deleted';
export type IdentityUniversalSource = 'system' | 'institutional' | 'base';

export interface IdentityUniversal {
  identityId: string;
  identityType: string;
  status: IdentityUniversalStatus;
  source: IdentityUniversalSource;
  createdAt: string;
  updatedAt: string;
}

/**
 * Creates a structurally valid identity record. Lifecycle state and source are
 * required inputs; this factory never activates or classifies an identity.
 */
export function createIdentityUniversal(options: {
  identityId: string;
  identityType: string;
  status: IdentityUniversalStatus;
  source: IdentityUniversalSource;
  createdAt?: string;
  updatedAt?: string;
}): IdentityUniversal {
  if (!options.identityId || options.identityId.trim() === '') {
    throw new Error('identityId es requerido');
  }
  if (!options.identityType || options.identityType.trim() === '') {
    throw new Error('identityType es requerido');
  }
  if (!options.status) {
    throw new Error('status es requerido explícitamente');
  }
  if (!options.source) {
    throw new Error('source es requerido explícitamente');
  }

  const now = new Date().toISOString();
  return {
    identityId: options.identityId,
    identityType: options.identityType,
    status: options.status,
    source: options.source,
    createdAt: options.createdAt ?? now,
    updatedAt: options.updatedAt ?? now,
  };
}