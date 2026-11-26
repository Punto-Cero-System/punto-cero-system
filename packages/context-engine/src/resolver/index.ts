/**
 * @fileoverview Resolver Services — FASE 6 BLOQUE 4.
 * Capas de resolución neutralas para System Core providers.
 * Sin lógica vertical, sin autorización, sin persistencia.
 * Preparados para inyección de dependencias.
 */
export * from './organization';
export * from './workspace';
export * from './membership';
export * from './license';
export * from './entitlement';
/**
 * Generic no-op resolver; missing inputs remain unresolved.
 * Usado como fallback cuando no hay implementación concreta.
 */
export class DefaultResolver {
  resolve(input: any): any {
    return null;
  }
}