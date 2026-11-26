// ConsumerCapabilityDeclaration - declaración de capabilities estandarizada de consumer para Consumer Integration Framework
// Parte del Consumer Integration Framework - FASE 9
// Horizontal (no vertical logic): Legal, Medical, Business, One

export interface ConsumerCapabilityDeclaration { 
  /** Identificador único de la declaración */
  capabilityId: string;
  /** Nombre de la capability */
  capabilityName: string;
  /** Versión de la capability */
  capabilityVersion: string;
  /** Description opcional */
  description?: string;
  /** Identificación de la capability */
  identification: string;
  /** Indica si la capability está disponible */
  available: boolean;
  /** Límits de consumo de esta capability */
  limits?: {
    maxRequests?: number;
    maxConcurrent?: number;
    quota?: number;
  };
  /** Metadata adicional */
  metadata?: Record<string, unknown>;
}