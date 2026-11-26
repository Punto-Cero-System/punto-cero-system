export interface AuthorizationDecision {
  contract_version: string;
  decision: 'ALLOW' | 'DENY' | 'UNKNOWN';
  scopes: string[];
  roles: string[];
  enforced: boolean;
}

export class AuthorizationEngine {

  authorize(sessionContext: any, capability: string): AuthorizationDecision {
    // 1. Identity verification
    if (sessionContext.identity.verified !== true) {
      return {
        contract_version: '1.0.0',
        decision: 'DENY',
        scopes: [],
        roles: [],
        enforced: false
      };
    }

    // 2. Membership evidence (Membership NO es autorizacion, solo aporta evidencia)
    if (!sessionContext.membership || sessionContext.membership.membershipStatus !== 'active') {
      return {
        contract_version: '1.0.0',
        decision: 'DENY',
        scopes: [],
        roles: [],
        enforced: false
      };
    }

    // 3. Capability check - capability solicitada vs capabilities autorizadas
    const capabilitiesAllowed = sessionContext.capabilities.allowed;
    if (!capabilitiesAllowed.includes(capability)) {
      return {
        contract_version: '1.0.0',
        decision: 'DENY',
        scopes: [],
        roles: [],
        enforced: false
      };
    }

    // 4. License validation - verificar que capability esta en license capabilityReferences
    const licenseCapabilityReferences = sessionContext.license.capabilityReferences || [];
    if (!licenseCapabilityReferences.includes(capability)) {
      return {
        contract_version: '1.0.0',
        decision: 'DENY',
        scopes: [],
        roles: [],
        enforced: false
      };
    }

    // Si todos los checks pasan, conceder acceso
    const scopes = [capability];
    const roles = ['can:execute'];

    return {
      contract_version: '1.0.0',
      decision: 'ALLOW',
      scopes: scopes,
      roles: roles,
      enforced: true
    };
  }
}