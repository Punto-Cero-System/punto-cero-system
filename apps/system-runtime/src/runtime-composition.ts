//
// FASE 80.2 — Universal Login to Legal Working Flow
// Minimum runtime composition for Legal Consumer L2 integration
// NO modifica Core L1, contratos ni Universal Adapter base
//
// This file defines the minimum runtime configuration to enable
// a functional flow: User -> Login Universal -> Runtime -> Legal -> Operation
//

// Legal Consumer L2 Registration
//
const LEGAL_CONSUMER_ID = 'punto-cero-legal';
const LEGAL_CONSUMER_TYPE = 'legal';
const LEGAL_CONSUMER_NAME = 'Punto Cero Legal';

// Legal capabilities namespace (FASE 80.2)
// These capabilities enable Legal vertical operations within Punto Cero System
const LEGAL_CAPABILITIES = [
  'legal.execute',
  'legal.context.read',
  'legal.clients.read',
  'legal.clients.write',
  'legal.cases.read',
  'legal.cases.write',
  'legal.documents.read',
  'legal.documents.write',
];

// Legal Workspace Binding (in-memory prototype, FASE 80.2)
// Maps consumerId -> workspace resolution
const legalWorkspaces = new Map<string, {
  workspaceId: string;
  consumerId: string;
  consumerType: string;
  resolved: boolean;
}>();

// Legal License Binding (in-memory prototype, FASE 80.2)
// Maps consumerId -> license status
const legalLicenses = new Map<string, {
  licenseId: string;
  consumerId: string;
  active: boolean;
  state: string;
}>();

// Register default Legal workspace binding (FASE 80.2)
// Generates a workspaceId based on consumerId prefix
legalWorkspaces.set(LEGAL_CONSUMER_ID, {
  workspaceId: ws_legal_,
  consumerId: LEGAL_CONSUMER_ID,
  consumerType: LEGAL_CONSUMER_TYPE,
  resolved: true,
});

// Register default Legal license binding (FASE 80.2)
// Enterprise license actively valid for Legal consumer
legalLicenses.set(LEGAL_CONSUMER_ID, {
  licenseId: 'legal-enterprise-license',
  consumerId: LEGAL_CONSUMER_ID,
  active: true,
  state: 'active',
});

// Legal Authorization Evaluator (FASE 80.2)
// Evaluates: consumer registered + valid capability + workspace assigned + license active
// Result: 'allowed' or 'denied' with full context return
function evaluateLegalAuthorization(
  consumerId: string,
  capability: string,
  workspaceId: string,
  licenseId: string
): { decision: 'allowed' | 'denied'; reason: string; workspaceId: string; licenseActive: boolean } {
  // 1. Verificar consumer registrado (solo legal conocido)
  if (consumerId !== LEGAL_CONSUMER_ID) {
    return { decision: 'denied', reason: 'consumer not recognized', workspaceId: '', licenseActive: false };
  }

  // 2. Verificar capability en namespace legal
  const hasLegalCapability = LEGAL_CAPABILITIES.includes(capability);
  if (!hasLegalCapability) {
    return { decision: 'denied', reason: 'capability not authorized for legal consumer', workspaceId: '', licenseActive: false };
  }

  // 3. Verificar workspace binding asignado
  const workspaceResolution = legalWorkspaces.get(consumerId);
  if (!workspaceResolution || !workspaceResolution.resolved) {
    return { decision: 'denied', reason: 'workspace not assigned to legal consumer', workspaceId: '', licenseActive: false };
  }

  // 4. Verificar licencia activa para el consumer
  const licenseRecord = legalLicenses.get(consumerId);
  const licenseActive = licenseRecord?.active ?? false;
  if (!licenseActive) {
    return { decision: 'denied', reason: 'license not active for legal consumer', workspaceId: '', licenseActive: false };
  }

  // 5. Todas las validaciones pasaron - acceso concedido
  return {
    decision: 'allowed',
    reason: 'legal consumer authorized',
    workspaceId: workspaceResolution.workspaceId,
    licenseActive: true,
  };
}

// Export names and functions for use by Runtime adapter and composition
export const legalConsumerId = LEGAL_CONSUMER_ID;
export const legalConsumerType = LEGAL_CONSUMER_TYPE;
export const legalConsumerName = LEGAL_CONSUMER_NAME;
export const legalCapabilities = LEGAL_CAPABILITIES;
export { evaluateLegalAuthorization };
export { legalWorkspaces, legalLicenses };
