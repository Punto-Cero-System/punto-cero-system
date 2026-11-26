// ConsumerCatalog - catálogo de consumer para Consumer Integration Framework
// Parte del Consumer Integration Framework - FASE 9
// Horizontal (no vertical logic): Legal, Medical, Business, One

import type { ConsumerStatus } from './ConsumerManifest';

export interface ConsumerCatalog {
  /** Agregar consumer al catálogo */
  addConsumer(consumer: any): boolean;
  /** Remover consumer del catálogo */
  removeConsumer(consumerId: string): boolean;
  /** Obtener consumer por ID */
  getConsumer(consumerId: string): any;
  /** Listar todos los consumers */
  listAllConsumers(): any[];
  /** Listar consumers por status */
  listConsumersByStatus(status: ConsumerStatus): any[];
  /** Listar consumers habilitados */
  listEnabledConsumers(): any[];
  /** Listar consumers por tipo */
  listConsumersByType(consumerType: string): any[];
  /** Actualizar consumer en catálogo */
  updateConsumer(consumer: any): boolean;
  /** Buscar consumer por criterio */
  searchConsumers(criteria: Record<string, unknown>): any[];
  /** Obtener estadísticas del catálogo */
  getCatalogStats(): {
    total: number;
    enabled: number;
    disabled: number;
    byType: Record<string, number>;
    byStatus: Record<string, number>;
  };
}