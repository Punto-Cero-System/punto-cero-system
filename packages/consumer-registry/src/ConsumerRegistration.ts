// ConsumerRegistration - registro estandarizado de consumer para Consumer Integration Framework
// Parte del Consumer Integration Framework - FASE 9
// Horizontal (no vertical logic): Legal, Medical, Business, One

import type { ConsumerLifecycleStatus, ConsumerManifest } from './ConsumerManifest';

export interface ConsumerRegistration {
  /** Registrar un nuevo consumer */
  registerConsumer(manifest: ConsumerManifest): boolean;
  /** Actualizar consumer existente */
  updateConsumerStatus(manifestId: string, status: ConsumerLifecycleStatus): boolean;
  /** Habilitar consumer */
  enableConsumer(manifestId: string): boolean;
  /** Deshabilitar consumer */
  disableConsumer(manifestId: string): boolean;
  /** Versionar consumer */
  versionConsumer(manifestId: string, newVersion: string): boolean;
  /** Obtener consumer por manifestId */
  getConsumer(manifestId: string): any;
  /** Listar todos los consumers */
  listConsumers(): any[];
  /** Verificar si consumer existe */
  exists(manifestId: string): boolean;
}