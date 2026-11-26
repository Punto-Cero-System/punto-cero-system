// ConsumerDescriptor - descriptor de consumer para Consumer Integration Framework
// Parte del Consumer Integration Framework - FASE 9
// Horizontal (no vertical logic): Legal, Medical, Business, One

import type { ConsumerLifecycleStatus } from './ConsumerManifest';

export interface ConsumerDescriptor {
  /** Identificador único del manifiesto */
  manifestId: string;
  /** Estado actual del consumer en el runtime */
  status: ConsumerLifecycleStatus;
  /** ConsumerRegistry donde está registrado */
  registryReference: string;
  /** Fecha de registro */
  registeredAt: string;
  /** Última actualización de estado */
  lastUpdated: string;
  /** Si el consumer está habilitado */
  enabled: boolean;
  /** Si el consumer está versionado */
  versioned: boolean;
  /** Metadata adicional */
  metadata: Record<string, unknown>;
}