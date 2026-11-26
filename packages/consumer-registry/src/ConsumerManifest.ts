// ConsumerManifest - Manifiesto estandarizado de consumer para Consumer Integration Framework
// Parte del Consumer Integration Framework - FASE 9
// Horizontal (no vertical logic): Legal, Medical, Business, One

// Status del consumer
export type ConsumerStatus = 'active' | 'inactive' | 'pending' | 'disabled' | 'versioned' | 'revoked';

export type ConsumerType = 'legal' | 'medical' | 'business' | 'one' | 'system-ai' | 'partner' | 'integrator' | 'horizontal' | 'unknown';

export type ConsumerLifecycleStatus = 'initialized' | 'registered' | 'enabled' | 'disabled' | 'versioning' | 'revoked';

// Manifiesto del consumer - información estática del consumer
export interface ConsumerManifest { 
  /** Identificador único del consumer */
  consumerId: string;
  /** Tipo de consumer (horizontal/unknown para foundation) */
  consumerType: ConsumerType;
  /** Nombre humano-readable del consumer */
  consumerName: string;
  /** Versión del manifest */
  manifestVersion: string;
  /** Fecha de creación del manifest */
  createdAt: string;
  /** Última actualización del manifest */
  updatedAt: string;
  /** Descripción opcional del consumer */
  description?: string;
  /** Capabilities que el consumer declara que puede soportar */
  declaredCapabilities: string[];
  /** Licencias que el consumer requiere/usa */
  requiredLicenses: string[];
  /** Entitlements esperadas del consumer */
  expectedEntitlements: string[];
  /** Assignment configuration */
  assignmentConfig: {
    defaultScope: 'organization' | 'workspace';
    maxWorkspaces?: number;
    maxUsers?: number;
  };
}

// Descriptor del consumer - información de configuración runtime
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

// Metadatos del consumer - información adicional del consumer
export interface ConsumerMetadata { 
  /** Información de contacto */
  contact?: {
    email?: string;
    phone?: string;
    url?: string;
  };
  /** Información de territorio */
  territory?: {
    countries: string[];
    regions?: string[];
  };
  /** Información de versión */
  versionInfo?: {
    consumerVersion?: string;
    manifestVersion?: string;
    lastUpdated?: string;
  };
  /** Capabilities realmente soportadas (diferentes a las declaradas) */
  supportedCapabilities?: string[];
  /** Límits reales de consumo */
  actualLimits?: {
    maxWorkspaces?: number;
    maxUsers?: number;
    quota?: number;
  };
  /** Políticas de seguridad */
  securityPolicies?: {
    allowDirectRpc?: boolean;
    requireSignedRequests?: boolean;
    sandboxEnabled?: boolean;
  };
}