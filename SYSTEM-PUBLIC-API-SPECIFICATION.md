# SYSTEM-PUBLIC-API-SPECIFICATION.md

## 1. Public API v1.0.0 (fundación)

### runtime-contracts

- `RuntimeRequest`
- `RuntimeResponse`
- `RuntimeIdentity`
- `RuntimeContext`
- `RuntimeAuthorization`
- `RuntimeCapability`
- `RuntimeAudit`
- `RuntimeNotification`
- `RuntimeExecution`
- Enums y constantes de versión.

### contracts

- `Consumer`
- `Context`
- `Capability`
- `Workspace`
- `ContractMetadata`
- `CoreContractReference`

### context-engine

- `Identity`
- `ContextIdentity`
- `OrganizationContext`
- `Tenant`
- `WorkspaceContext`
- `LicenseContext`
- `UniversalContext`
- `ContextRuntime`
- `Authorization` / `AuthorizationEvaluator`

### consumer-registry

- `Consumer`
- `ConsumerIdentity`
- `ConsumerUniversal`
- `createConsumerUniversal`

### universal-adapter

- `UniversalAdapter`
- `OneConsumerAdapter`
- `OneSystemConnector`
- `OneIntegrationGateway`
- `OneIntegrationProfile`
- `AdapterRequest` / `AdapterResponse`
- `ConsumerAdapter`
- `ConsumerMetadata` / `Capability` / `CapabilitySet` / `ConsumerStatus`
- Transport: `RuntimeBridgeClient`, `AdapterRuntimeMapper`

### runtime-bridge

- `BridgeRequest`, `BridgeResponse`, `BridgeHealth`, `RuntimeBridge`
- Transportes y configuración

### system-runtime

- Contratos y runtime por dominio (identity, context, authorization, capability, consumer_registry, gateway, integration, audit, notification)

## 2. Internal API

- `core-client` (sin conexión real)
- Paquetes `system-*`
- `execution-orchestration`, `governance-runtime`, `policy-runtime`
- Apps `portal`, `gateway`
- Placeholders `context`, `sdk`

## 3. Criterio

Solo los componentes de fundación listados en Public API v1.0.0 deben considerarse estables para integración de consumidores. El resto permanece interno.
