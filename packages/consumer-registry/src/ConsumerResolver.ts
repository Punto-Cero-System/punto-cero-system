// ConsumerResolver - resolutor de consumer para Consumer Integration Framework
// Parte del Consumer Integration Framework - FASE 9
// Horizontal (no vertical logic): Legal, Medical, Business, One

import type { ConsumerAssignment } from './ConsumerAssignment';
import type { ConsumerStatus } from './ConsumerManifest';

export interface ConsumerResolver {
  /** Resolver un consumer por manifestId */
  resolveConsumer(manifestId: string): { consumer: any; status: string; error?: string };
  /** Resolver consumer por consumerId */
  resolveConsumerById(consumerId: string): { consumer: any; status: string; error?: string };
  /** Validar assignment de consumer */
  validateAssignment(assignment: ConsumerAssignment): { valid: boolean; reason?: string };
  /** Obtener consumer activo por workspace */
  getActiveConsumerByWorkspace(workspaceId: string): { consumer: any; assignment: ConsumerAssignment } | null;
  /** Obtener consumers por estado */
  getConsumersByStatus(status: ConsumerStatus): any[];
  /** Actualizar status de consumer */
  updateConsumerStatusByManifest(manifestId: string, status: ConsumerStatus): boolean;
}