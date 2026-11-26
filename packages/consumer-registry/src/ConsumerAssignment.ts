// ConsumerAssignment - assignment estandarizado de consumer para Consumer Integration Framework
// Parte del Consumer Integration Framework - FASE 9
// Horizontal (no vertical logic): Legal, Medical, Business, One

import type { ConsumerStatus } from './ConsumerManifest';

export interface ConsumerAssignment {
  /** Identificador único del assignment */
  assignmentId: string;
  /** Referencia al consumer */
  consumerId: string;
  /** Referencia al workspace */
  workspaceId: string;
  /** Scope del assignment */
  scope: 'organization' | 'workspace';
  /** Status del assignment */
  status: ConsumerStatus;
  /** Fecha de asignación */
  assignedAt: string;
  /** Fecha de expiración */
  expiresAt?: string;
  /** Capabilities asignadas */
  assignedCapabilities: string[];
  /** Límits asignados */
  assignedLimits: {
    maxWorkspaces?: number;
    maxUsers?: number;
    quota?: number;
  };
}