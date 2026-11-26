export interface SessionContext {
  // 1. identity - Identidad de entrada y ejecución
  identity: {
    userId: string;
    identityReference: string;
    identityType: string;
    providerReference: string;
    status: string;
    verified: boolean;
    createdAt: string;
    updatedAt: string;
  };

  // 2. organization - Información organizacional
  organization: {
    organizationReference: string;
    organizationName: string;
    organizationStatus: string;
    ownerReference: string;
  };

  // 3. workspace - Información del workspace
  workspace: {
    workspaceReference: string;
    workspaceName: string;
    workspaceType: string;
    workspaceStatus: string;
  };

  // 4. license - Información de licencia
  license: {
    licenseReference: string;
    licenseType: string;
    licenseStatus: string;
    capabilityReferences: string[];
    limits?: Record<string, number>;
    validFrom?: string;
    validUntil?: string;
  };

  // 5. capabilities - Capacidades declaradas y autorizadas
  capabilities: {
    declared: string[];
    allowed: string[];
  };

  // 6. membership - Evidencia de pertenencia (NO autorización)
  membership: {
    identityReference: string;
    organizationReference: string;
    workspaceReference: string;
    roleReferences: string[];
    membershipStatus: string;
  };

  // 7. authorization - Decisión central de autorización
  authorization: {
    decision: 'ALLOW' | 'DENY' | 'UNKNOWN';
    issuedAt: string;
    reason: string;
    scopes: string[];
    roles: string[];
    evidence: Record<string, unknown>;
  };

  // 8. runtime - Contexto de ejecución (reutiliza RuntimeContext)
  runtime: RuntimeContext;

  // 9. metadata - Metadatos de sesión
  metadata: {
    sessionId: string;
    startedAt: string;
    lastActivityAt: string;
    landingType: 'System' | 'One' | 'Legal' | 'Medical' | 'Business' | 'system-ai';
    vertical?: string;
  };

  // 10. pipelineTrail opcional - Trazabilidad de pasos
  pipelineTrail?: {
    startedAt: string;
    completedAt?: string;
    steps: Record<string, { status: string; evidence?: Record<string, unknown> }>;
  };
}