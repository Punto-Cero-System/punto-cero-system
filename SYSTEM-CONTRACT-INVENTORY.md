# SYSTEM-CONTRACT-INVENTORY.md

## 1. Inventario de contratos

### Runtime

- RuntimeRequest, RuntimeResponse, RuntimeIdentity, RuntimeContext, RuntimeAuthorization, RuntimeCapability, RuntimeAudit, RuntimeNotification, RuntimeExecution.
- Enums: IdentityState, ExecutionStage, ExecutionStatus, AuthorizationDecision, ConsumerType, CapabilityState, AdmissionOutcome.

### Identity

- Identity, ContextIdentity, ConsumerIdentity, ExternalIdentityMapping, IdentityFederationContract, OneFederatedIdentityContract, OneExternalIdentityFederationContract, ConsumerIdentityAccessContract, ConsumerIdentityResolver.

### Context

- Context, UniversalContext, SystemContext, OrganizationContext, Tenant, WorkspaceContext, LicenseContext, ContextRuntime, OneFederatedContextContract, OneFederatedContextSandboxContract, OneExternalContextFederationContract, OneContextSandboxAdapter, OneExternalContextAdapter.

### Capability

- Capability, RuntimeCapability, OneCapabilityFederationContract, OneExternalCapabilityFederationContract, OneExternalCapabilityAdapter.

### Consumer

- Consumer, ConsumerUniversal, createConsumerUniversal, ConsumerIdentity, OneConsumerAdapter, OneAuthorityMap, ConsumerAccessFlowContract, ConsumerAccessOrchestrator.

### Transport

- RuntimeBridgeClient, AdapterRuntimeMapper, OneExternalTransportContract, OneExternalConnectorClient.

### Bridge

- BridgeRequest, BridgeResponse, BridgeHealth, RuntimeBridge.

### Connector

- OneExternalConsumerContract, OneExternalConnectionContract, OneSystemConnector, OneIntegrationGateway, OneIntegrationProfile, OneExternalAdapter, OneHandshakeContract, AdapterRequest, AdapterResponse, ConsumerAdapter, ConsumerMetadata, Capability, CapabilitySet, ConsumerStatus.

## 2. Versionado

- Runtime contracts: 1.0.0.
- Contratos externos de One: 1.0.0 (default en factories).
- Paquetes de fundación: 0.1.0.

## 3. Hallazgos

- Duplicación de `CoreContractReference` en contracts.
- Placeholders `packages/context` y `packages/sdk`.
- Contratos de fundación coherentes y neutrales.
