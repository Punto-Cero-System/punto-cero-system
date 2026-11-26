// ConsumerBootstrap - bootstrap de consumer para Consumer Integration Framework
// Parte del Consumer Integration Framework - FASE 9
// Horizontal (no vertical logic): Legal, Medical, Business, One

export interface ConsumerBootstrap { 
  /** Bootstrap inicial del system de consumers */
  initialize(): boolean;
  /** Registrar consumers por defecto */
  registerDefaultConsumers(): boolean;
  /** Cargar configuración de consumers */
  loadConfiguration(configPath: string): boolean;
  /** Verificar salud del sistema de consumers */
  healthCheck(): { healthy: boolean; issues: string[] };
  /** Obtener estado completo del sistema de consumers */
  getSystemStatus(): {
    totalConsumers: number;
    registered: number;
    enabled: number;
    pending: number;
    failed: number;
    byType: Record<string, number>;
    byStatus: Record<string, number>;
  };
  /** Sincronizar consumers con registro externo */
  syncWithExternalRegistry(externalRegistryPath: string): boolean;
}