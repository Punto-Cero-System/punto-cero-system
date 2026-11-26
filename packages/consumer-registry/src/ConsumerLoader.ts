// ConsumerLoader - loader de consumer para Consumer Integration Framework
// Parte del Consumer Integration Framework - FASE 9
// Horizontal (no vertical logic): Legal, Medical, Business, One

import type { ConsumerManifest } from './ConsumerManifest';

export interface ConsumerLoader {
  /** Cargar un consumer desde un manifiesto */
  loadConsumer(manifest: ConsumerManifest): boolean;
  /** Cargar consumers desde un directorio */
  loadConsumersFromDirectory(directory: string): boolean;
  /** Cargar consumer desde URI */
  loadConsumerFromURI(uri: string): boolean;
  /** Validar un manifest antes de cargarlo */
  validateManifest(manifest: ConsumerManifest): { valid: boolean; errors: string[] };
  /** Obtener consumer por ID después de cargarlo */
  getLoadedConsumer(consumerId: string): any;
  /** Listar consumers cargados */
  listLoadedConsumers(): any[];
}