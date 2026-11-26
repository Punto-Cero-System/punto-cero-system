// ConsumerMetadata - metadatos estandarizados de consumer para Consumer Integration Framework
// Parte del Consumer Integration Framework - FASE 9
// Horizontal (no vertical logic): Legal, Medical, Business, One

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