import { RuntimeStorage } from '../runtime-infrastructure/src/storage'
import { MemoryRuntimeStorage } from '../runtime-infrastructure/src/storage'
import { PostgresRuntimeStorage } from './postgres'
import { RuntimeConfig } from '../runtime-hardening/src/configuration'

/**
 * ProviderSelection - Selecciona el provider de RuntimeStorage basado en configuración.
 *
 * Utiliza el campo `environment` de RuntimeConfig para determinar qué provider usar:
 * - "development" o undefined: MemoryRuntimeStorage (en-memory, para tests/desarrollo)
 * - "production": PostgresRuntimeStorage (con DatabaseConnection inyectado)
 *
 * Este patrón permite cambiar de provider sin modificar el código de consumo,
 * satisfaciendo el requisito de "no lógica duplicada" y "mediante configuración".
 */
export class ProviderSelection {

  constructor(public readonly config: RuntimeConfig) {}

  getStorage(): RuntimeStorage {
    if (this.config.environment === 'production') {
      // En producción se requiere una DatabaseConnection
      // Por ahora lanzamos error si no hay configuración de conexión
      const connection: any = this.config.features?.databaseConnection
      if (!connection) {
        throw new Error('PostgresRuntimeStorage requiere DatabaseConnection en features.databaseConnection para environment=production')
      }
      return new PostgresRuntimeStorage(connection)
    }

    // Default: development / testing — usar MemoryRuntimeStorage
    return new MemoryRuntimeStorage()
  }

  /**
   * Factory method to create provider selection from config
   */
  static create(config: RuntimeConfig): ProviderSelection {
    return new ProviderSelection(config)
  }
}