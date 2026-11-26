"use strict";
/**
 * Runtime Contracts — Shared neutral contract layer (BLOQUE 9A.2).
 *
 * TypeScript interfaces neutrales compartidas entre System Runtime (Python)
 * y Universal Consumer Adapter (TypeScript). Sin logica de negocio, sin
 * verticales, sin dependencias de implementacion.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.__all__ = exports.CONTRACT_VERSION = exports.VERTICAL_RUNTIME_CONTRACTS_TYPES = exports.SYSTEM_RUNTIME_CONTRACTS_TYPES = exports.CORE_RUNTIME_CONTRACTS_TYPES = void 0;
// -- Constantes de separacion arquitectonica -----------------------------
exports.CORE_RUNTIME_CONTRACTS_TYPES = [
    'RuntimeRequest',
    'RuntimeResponse',
    'RuntimeIdentity',
    'RuntimeContext',
    'RuntimeAuthorization',
    'RuntimeCapability',
    'RuntimeAudit',
    'RuntimeNotification',
    'RuntimeExecution',
];
exports.SYSTEM_RUNTIME_CONTRACTS_TYPES = [
    'workspace_contract',
    'tenant_contract',
    'organization_contract',
    'consumer_contract',
];
exports.VERTICAL_RUNTIME_CONTRACTS_TYPES = [
    'legal_contract',
    'medical_contract',
    'business_contract',
    'one_contract',
];
exports.CONTRACT_VERSION = '1.0.0';
exports.__all__ = [
    'RuntimeIdentity',
    'RuntimeContext',
    'RuntimeAuthorization',
    'RuntimeCapability',
    'RuntimeAudit',
    'RuntimeNotification',
    'RuntimeExecution',
    'RuntimeRequest',
    'RuntimeResponse',
    'IdentityState',
    'ExecutionStage',
    'ExecutionStatus',
    'AuthorizationDecision',
    'ConsumerType',
    'CapabilityState',
    'AdmissionOutcome',
    'CONTRACT_VERSION',
    'CORE_RUNTIME_CONTRACTS_TYPES',
    'SYSTEM_RUNTIME_CONTRACTS_TYPES',
    'VERTICAL_RUNTIME_CONTRACTS_TYPES',
];
