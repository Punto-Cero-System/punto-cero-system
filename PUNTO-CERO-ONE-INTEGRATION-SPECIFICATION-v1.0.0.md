# PUNTO-CERO-ONE-INTEGRATION-SPECIFICATION-v1.0.0.md

## 1. Executive Summary

### 1.1 Propósito

Esta especificación define la integración oficial y definitiva entre **Punto Cero One** (consumidor/producto L2) y **Punto Cero System** (autoridad L1). Su objetivo es consolidar la fundación arquitectónica implementada en el repositorio `punto-cero-system` y servir como documento de referencia único, reemplazando la consulta dispersa de documentos de auditoría, diseño y certificación generados durante la fase de fundación.

### 1.2 Objetivos

- Establecer a **Punto Cero System** como autoridad única de identidad, contexto, capacidades, runtime y autorización.
- Definir a **Punto Cero One** como consumidor L2, sin autoridad universal paralela.
- Permitir que One consuma capacidades transversales únicamente mediante contratos neutrales y versionados.
- Garantizar desacoplamiento total entre System y One, incluyendo ausencia de dependencias verticales y de acceso directo al Core L1.
- Establecer flujos oficiales de autenticación, contexto y capacidades con semántica fail-closed.
- Formalizar fronteras, responsabilidades, reglas de integración y roadmap.

### 1.3 Principios

1. **System es autoridad.** Identidad, contexto, capacidades, runtime y autorización pertenecen a System.
2. **One es consumidor.** One controla interfaz, experiencia, comunidad y datos propios, pero no la autoridad universal.
3. **Todo pasa por el Universal Consumer Adapter.** No existe comunicación directa entre One y Core L1.
4. **Fail-closed por defecto.** Ante ausencia de contexto, identidad, autorización o runtime, la operación se rechaza.
5. **Contratos neutrales.** Los contratos no contienen lógica de negocio ni reglas de dominio de One.
6. **Sin bypass.** Ningún consumidor puede omitir validación, contexto ni autorización.
7. **Sin dependencias verticales.** One no depende de Legal, Medical ni Business, ni viceversa.
8. **Runtime neutral.** El runtime transporta y valida; no interpreta negocio.

### 1.4 Alcance

Incluye:

- arquitectura de integración System ↔ One;
- componentes de fundación implementados en `punto-cero-system`;
- contratos oficiales inventariados;
- flujos de autenticación, contexto y capacidades;
- fronteras y reglas de integración;
- componentes pendientes y roadmap.

No incluye:

- implementación real en el repositorio de Punto Cero One;
- HTTP productivo real;
- login universal productivo;
- federación real con identidades externas;
- despliegue, observabilidad distribuida ni seguridad productiva.

### 1.5 Estado actual

La fundación arquitectónica se considera **completada** a nivel documental y de implementación base. Existen contratos neutrales, adaptadores sandbox, runtime contracts, runtime bridge, context engine, consumer registry y componentes específicos de One. No existe integración operativa real ni conexión productiva con el repositorio de One.

---

## 2. Arquitectura General

```text
                Punto Cero System

                 Portal System
                       │
                       ▼
              Universal Identity
                       │
                       ▼
               Universal Context
                       │
                       ▼
            Universal Capabilities
                       │
                       ▼
            Universal Consumer Adapter
                       │
                       ▼
              OneSystemConnector
                       │
                       ▼
         External Connector Boundary
                       │
                       ▼
                 Punto Cero One
```

### 2.1 Responsabilidad de cada componente

- **Portal System**: punto de entrada universal del usuario. Presenta el ecosistema y canaliza el acceso, sin lógica de dominio vertical.
- **Universal Identity**: autoridad de identidad global, autenticación, federación y estado de identidad.
- **Universal Context**: consolidación de organización, workspace, tenant y entorno asociados a la identidad.
- **Universal Capabilities**: capacidades transversales disponibles, su estado y autorización.
- **Universal Consumer Adapter**: frontera oficial entre System y consumidores L2. Valida consumidor, contexto y autorización; transforma solicitudes/respuestas.
- **OneSystemConnector**: conector neutral específico de One. Gestiona handshake, validación contractual, compatibilidad, transformación y estado de conexión.
- **External Connector Boundary**: límite de integración externa que evita acceso directo a internals de System y mantiene neutralidad.
- **Punto Cero One**: consumidor L2. Implementa experiencia, comunidad y funcionalidades propias, consumiendo autoridades universales de System.

---

## 3. Componentes Oficiales

### 3.1 Core L1

- **Propósito**: autoridad base del ecosistema. Define contratos, políticas y servicios compartidos aprobados.
- **Responsabilidades**: contratos canónicos, autoridad de identidad global, contexto organizacional, autorización transversal, licencias y entitlements.
- **Dependencias**: ninguna dependencia de consumidores L2.
- **Fronteras**: no contiene reglas especializadas de vertical. No es modificado por System ni por consumidores. One no accede directamente a Core L1.

### 3.2 Runtime

- **Propósito**: ejecutar capacidades transversales de forma neutral.
- **Responsabilidades**: validación, enrutamiento, ejecución, auditoría neutral, notificaciones neutrales y estados de ejecución.
- **Dependencias**: Runtime Contracts, System Runtime.
- **Fronteras**: no interpreta lógica de negocio. No contiene reglas de dominio de One.

### 3.3 Runtime Contracts

- **Propósito**: capa compartida y neutral de contratos entre System Runtime (Python) y Universal Consumer Adapter (TypeScript).
- **Responsabilidades**: definir `RuntimeRequest`, `RuntimeResponse`, identidad, contexto, autorización, capacidad, auditoría, notificación y ejecución.
- **Dependencias**: ninguna dependencia vertical.
- **Fronteras**: contratos neutrales. No contienen lógica de negocio ni detalles de implementación.

### 3.4 Runtime Bridge

- **Propósito**: transporte neutral entre System Runtime y el adapter de consumidor.
- **Responsabilidades**: ejecución remota, health, versionado, transporte HTTP/IPC, configuración, rate limiting y seguridad de transporte.
- **Dependencias**: Runtime Contracts.
- **Fronteras**: es transporte, no autoridad. No concede acceso por sí mismo. Falla en modo cerrado si no está disponible.

### 3.5 Universal Consumer Adapter

- **Propósito**: frontera oficial entre System y consumidores L2.
- **Responsabilidades**: inicialización, validación de consumidor, validación de contexto, verificación de autorización, ejecución de capacidades y normalización de respuestas.
- **Dependencias**: contratos públicos, consumer registry, runtime bridge.
- **Fronteras**: no contiene lógica de negocio vertical. No accede a Core L1 ni a bases de datos externas.

### 3.6 Consumer Registry

- **Propósito**: registro y validación conceptual de consumidores L2.
- **Responsabilidades**: almacenar metadata de consumidor, tipo, estado, capacidades declaradas y validaciones básicas.
- **Dependencias**: contratos públicos.
- **Fronteras**: el registro no implica autorización automática ni certificación productiva.

### 3.7 Context Engine

- **Propósito**: modelar y evaluar contexto universal.
- **Responsabilidades**: identidad, organización, tenant, workspace, licencia, autorización y contexto universal.
- **Dependencias**: contratos públicos.
- **Fronteras**: el contexto es autoridad de System. One recibe y valida contexto; no lo define como autoridad.

### 3.8 OneConsumerAdapter

- **Propósito**: adaptador específico de One sobre la base universal.
- **Responsabilidades**: validación de contexto de One, evaluación de identidad, recepción de contexto, ejecución de capacidades para `consumerType: "One"` y fail-closed ante falta de contexto o runtime.
- **Dependencias**: Universal Adapter, Consumer Registry, Runtime Bridge.
- **Fronteras**: no contiene lógica de negocio de One. No autoriza por sí mismo.

### 3.9 OneSystemConnector

- **Propósito**: conector neutral de One con System.
- **Responsabilidades**: handshake, validación contractual, compatibilidad, transformación request/response, estado de conexión, federación de identidad/contexto/capacidades y boundary validation.
- **Dependencias**: Runtime Contracts, contratos externos de One.
- **Fronteras**: no implementa conexión real externa ni lógica de negocio.

---

## 4. Flujo de Autenticación

```text
Usuario

↓

System Login

↓

Identity

↓

Identity Federation

↓

One
```

### 4.1 Autoridad

La autoridad de autenticación reside en System. System emite y valida identidad universal. One no mantiene una autoridad global paralela.

### 4.2 Federación

La federación conecta una identidad universal de System con una referencia de identidad en One. El mapeo se valida mediante contratos de federación. La federación no implica acceso automático a capacidades.

### 4.3 Fail-closed

Si la identidad no existe, no está activa o pendiente, o el mapeo es inválido, el resultado es `DENY` o `FAIL_CLOSED`. No se concede acceso por defecto.

### 4.4 Estados

Estados relevantes de federación de identidad:

- `pending`
- `mapped`
- `federated`
- `rejected`
- `revoked`

Estados de acceso de consumidor:

- `requested`
- `validated`
- `granted`
- `denied`
- `revoked`

Estados de conexión:

- `registered`
- `initializing`
- `connected`
- `degraded`
- `disconnected`
- `rejected`

---

## 5. Flujo de Contexto

```text
Identity

↓

Organization

↓

Workspace

↓

Tenant

↓

Environment

↓

One
```

### 5.1 Descripción

El contexto universal se deriva de la identidad autenticada. Incluye organización, workspace, tenant y entorno. One recibe este contexto y debe validarlo antes de cualquier operación. La ausencia de identidad, workspace o licencia produce rechazo.

### 5.2 Validación en One

`OneConsumerAdapter` valida que el contexto contenga identidad, workspace y licencia. Evalúa el estado de identidad (`active` o `pending`) y la compatibilidad de consumidor/vertical. Ante contexto inválido, retorna `DENY` o `Fail Closed`.

---

## 6. Flujo de Capacidades

```text
Runtime

↓

Capability

↓

Universal Adapter

↓

One
```

### 6.1 Autorización

La autorización es decisión de System/Runtime. El adapter consulta y aplica la decisión. En la fase de fundación, la autorización por defecto es fail-closed hasta que exista fundación de autorización real.

### 6.2 Validación

Antes de ejecutar una capacidad, se validan:

1. consumidor registrado y compatible;
2. contexto válido;
3. autorización permitida.

### 6.3 Ejecución

Si todas las validaciones pasan y existe Runtime Bridge, la solicitud se transforma a `RuntimeRequest`, se ejecuta mediante el bridge y se normaliza como `AdapterResponse`.

### 6.4 Rechazo

La operación se rechaza si:

- el consumidor no es válido;
- el contexto es inválido;
- la autorización no es `allowed`;
- no existe Runtime Bridge;
- el runtime retorna error.

---

## 7. Contratos Oficiales

### 7.1 Versión contractual base

- Runtime Contracts: `1.0.0`
- Contratos externos de One: `1.0.0` (valor por defecto en factories)
- Paquetes de fundación (`contracts`, `universal-adapter`, `consumer-registry`): `0.1.0`
- Estado general: fundación implementada; no producción.

### 7.2 Inventario por categoría

#### Runtime

| Contrato / Tipo | Objetivo | Versión | Estado |
|---|---|---|---|
| `RuntimeRequest` | Solicitud neutral de ejecución | 1.0.0 | Implementado |
| `RuntimeResponse` | Respuesta neutral de ejecución | 1.0.0 | Implementado |
| `RuntimeIdentity` | Identidad neutral del runtime | 1.0.0 | Implementado |
| `RuntimeContext` | Contexto neutral del runtime | 1.0.0 | Implementado |
| `RuntimeAuthorization` | Autorización neutral del runtime | 1.0.0 | Implementado |
| `RuntimeCapability` | Capacidad neutral del runtime | 1.0.0 | Implementado |
| `RuntimeAudit` | Auditoría neutral del runtime | 1.0.0 | Implementado |
| `RuntimeNotification` | Notificación neutral del runtime | 1.0.0 | Implementado |
| `RuntimeExecution` | Estado de ejecución neutral | 1.0.0 | Implementado |
| Enums (`IdentityState`, `ExecutionStage`, `ExecutionStatus`, `AuthorizationDecision`, `ConsumerType`, `CapabilityState`, `AdmissionOutcome`) | Estados neutrales compartidos | 1.0.0 | Implementado |

#### Identity

| Contrato / Tipo | Objetivo | Versión | Estado |
|---|---|---|---|
| `Identity` (context-engine) | Identidad base | foundation | Implementado |
| `ContextIdentity` | Identidad de contexto | foundation | Implementado |
| `ConsumerIdentity` | Identidad de consumidor | foundation | Implementado |
| `ExternalIdentityMapping` | Mapeo identidad System ↔ externa | 1.0.0 | Implementado |
| `IdentityFederationContract` | Federación de identidad | 1.0.0 | Implementado |
| `OneFederatedIdentityContract` | Federación de identidad de One | 1.0.0 | Implementado |
| `OneExternalIdentityFederationContract` | Federación externa de identidad | 1.0.0 | Implementado |
| `ConsumerIdentityAccessContract` | Acceso de identidad de consumidor | 1.0.0 | Implementado |
| `ConsumerIdentityResolver` | Resolución de identidad de consumidor | 1.0.0 | Implementado |

#### Context

| Contrato / Tipo | Objetivo | Versión | Estado |
|---|---|---|---|
| `Context` (contracts) | Contexto universal base | 0.1.0 | Implementado |
| `UniversalContext` | Contexto universal consolidado | foundation | Implementado |
| `SystemContext` | Contexto de sistema | foundation | Implementado |
| `OrganizationContext` | Contexto organizacional | foundation | Implementado |
| `Tenant` | Contexto de tenant | foundation | Implementado |
| `WorkspaceContext` | Contexto de workspace | foundation | Implementado |
| `LicenseContext` | Contexto de licencia | foundation | Implementado |
| `ContextRuntime` | Contexto de runtime | foundation | Implementado |
| `OneFederatedContextContract` | Federación de contexto de One | 1.0.0 | Implementado |
| `OneFederatedContextSandboxContract` | Sandbox de contexto federado | 1.0.0 | Implementado |
| `OneExternalContextFederationContract` | Federación externa de contexto | 1.0.0 | Implementado |
| `OneContextSandboxAdapter` | Sandbox de contexto de One | 1.0.0 | Implementado |
| `OneExternalContextAdapter` | Adaptador externo de contexto | 1.0.0 | Implementado |

#### Capability

| Contrato / Tipo | Objetivo | Versión | Estado |
|---|---|---|---|
| `Capability` (contracts) | Capacidad disponible | 0.1.0 | Implementado |
| `RuntimeCapability` | Capacidad neutral de runtime | 1.0.0 | Implementado |
| `OneCapabilityFederationContract` | Federación de capacidades de One | 1.0.0 | Implementado |
| `OneExternalCapabilityFederationContract` | Federación externa de capacidades | 1.0.0 | Implementado |
| `OneExternalCapabilityAdapter` | Adaptador externo de capacidades | 1.0.0 | Implementado |

#### Transport

| Contrato / Tipo | Objetivo | Versión | Estado |
|---|---|---|---|
| `RuntimeBridgeClient` | Cliente HTTP del runtime bridge | 1.0.0 | Implementado |
| `AdapterRuntimeMapper` | Mapeo adapter ↔ runtime | 1.0.0 | Implementado |
| `BridgeRequest` / `BridgeResponse` / `BridgeHealth` | Transporte neutral Python | foundation | Implementado |
| `RuntimeBridge` (Protocol) | Interfaz de puente | foundation | Implementado |
| `OneExternalTransportContract` | Transporte externo neutral | 1.0.0 | Implementado |
| `OneExternalConnectorClient` | Cliente conector externo | 1.0.0 | Implementado |

#### Connector

| Contrato / Tipo | Objetivo | Versión | Estado |
|---|---|---|---|
| `OneExternalConsumerContract` | Contrato externo de consumidor One | 1.0.0 | Implementado |
| `OneExternalConnectionContract` | Conexión externa neutral | 1.0.0 | Implementado |
| `OneSystemConnector` | Conector System ↔ One | 1.0.0 | Implementado |
| `OneIntegrationGateway` | Gateway de integración One | 1.0.0 | Implementado |
| `OneIntegrationProfile` | Perfil unificado de integración | 1.0.0 | Implementado |
| `OneExternalAdapter` | Adaptador externo neutral | 1.0.0 | Implementado |
| `OneHandshakeContract` | Handshake neutral | 1.0.0 | Implementado |
| `AdapterRequest` / `AdapterResponse` | Modelos de adapter | 0.1.0 | Implementado |
| `ConsumerAdapter` | Interfaz estándar de adapter | 0.1.0 | Implementado |
| `ConsumerMetadata`, `Capability`, `CapabilitySet`, `ConsumerStatus` | Metadata y capacidades declaradas | 0.1.0 | Implementado |

#### Federation

| Contrato / Tipo | Objetivo | Versión | Estado |
|---|---|---|---|
| `IdentityFederationContract` | Federación de identidad | 1.0.0 | Implementado |
| `OneFederatedIdentityContract` | Identidad federada de One | 1.0.0 | Implementado |
| `OneExternalIdentityFederationContract` | Federación externa de identidad | 1.0.0 | Implementado |
| `OneFederatedContextContract` | Contexto federado de One | 1.0.0 | Implementado |
| `OneExternalContextFederationContract` | Federación externa de contexto | 1.0.0 | Implementado |
| `OneCapabilityFederationContract` | Capacidad federada de One | 1.0.0 | Implementado |
| `OneExternalCapabilityFederationContract` | Federación externa de capacidades | 1.0.0 | Implementado |
| `ConsumerAccessFlowContract` | Flujo de acceso de consumidor | 1.0.0 | Implementado |
| `ConsumerAccessOrchestrator` | Orquestación de acceso | 1.0.0 | Implementado |

#### Consumer

| Contrato / Tipo | Objetivo | Versión | Estado |
|---|---|---|---|
| `Consumer` (contracts) | Consumidor L2 base | 0.1.0 | Implementado |
| `ConsumerUniversal` | Consumidor universal | foundation | Implementado |
| `createConsumerUniversal` | Factory de consumidor universal | foundation | Implementado |
| `ConsumerIdentity` | Identidad de consumidor | foundation | Implementado |
| `OneConsumerAdapter` | Adaptador específico de One | 0.1.0 / 1.0.0 | Implementado |
| `OneAuthorityMap` | Mapa de autoridad System vs One | 1.0.0 | Implementado |

### 7.3 Contratos de System Runtime (Python)

Implementados en `packages/system-runtime/src/system_runtime/`:

- identity
- context
- authorization
- capability
- consumer_registry
- gateway
- integration
- audit
- notification

Estado: fundación implementada, neutral, sin lógica de negocio vertical.

---

## 8. Fronteras Arquitectónicas

### 8.1 System controla

- identidad;
- contexto;
- capacidades;
- runtime;
- autorización;
- licencias y entitlements;
- registro de consumidores;
- auditoría y notificaciones transversales.

### 8.2 One controla

- interfaz;
- experiencia de usuario;
- comunidad;
- funcionalidades propias;
- datos propios;
- reglas de dominio específicas de One.

### 8.3 Reglas de frontera

- One no accede directamente a Core L1.
- One no modifica contratos de System.
- One no crea identidad universal paralela.
- One no sustituye políticas globales de autorización.
- One consume capacidades mediante contratos y runtime.
- El registro de consumidor no otorga autorización automática.

---

## 9. Reglas de Integración

1. **Fail-closed**: toda ausencia de identidad, contexto, autorización o runtime produce rechazo.
2. **No bypass**: no se permite omitir validación, contexto ni autorización.
3. **Contratos neutrales**: los contratos no contienen lógica de negocio.
4. **Desacoplamiento**: System y One se comunican solo por contratos.
5. **Sin lógica de negocio en adapters**: los adapters validan, enrutan y normalizan únicamente.
6. **Sin acceso directo al Core**: toda comunicación con Core L1 ocurre mediante System.
7. **Comunicación únicamente mediante contratos**: no se permiten dependencias internas directas.
8. **Sin dependencias verticales**: One no depende de Legal, Medical ni Business.
9. **Versionado explícito**: cambios incompatibles requieren versión mayor y plan de migración.

---

## 10. Componentes Pendientes

NO IMPLEMENTADO:

- HTTP real productivo.
- Login universal productivo.
- Federación real con proveedores externos.
- Producción.
- Sincronización real entre System y One.
- Despliegue.
- Observabilidad distribuida.
- Seguridad productiva.
- SDK final de integración.
- Gateway productivo.

---

## 11. Roadmap

### Fase 1 — Fundación

**Estado: COMPLETADA**

Incluye monorepo, contratos base, context engine, consumer registry, universal adapter, runtime contracts, runtime bridge y componentes sandbox de One.

### Fase 2 — Adaptación del repositorio Punto Cero One

**Estado: PENDIENTE**

Adaptación del repositorio One para consumir contratos y autoridades de System.

### Fase 3 — Integración operativa

**Estado: PENDIENTE**

Conexión operativa real, HTTP, sincronización, validación end-to-end.

### Fase 4 — Producción

**Estado: PENDIENTE**

Despliegue, observabilidad, seguridad productiva y operación.

---

## 12. Architecture Decision Record

### ADR-001: System es autoridad

System es la fuente de autoridad para identidad, contexto, capacidades, runtime y autorización. Esta decisión evita autoridades paralelas y garantiza consistencia global.

### ADR-002: One es consumidor

One es un producto/consumidor L2. Controla su dominio y experiencia, pero consume autoridades universales de System.

### ADR-003: Runtime permanece neutral

El runtime transporta y valida, pero no interpreta lógica de negocio. Esto preserva neutralidad y reutilización.

### ADR-004: No existen dependencias verticales

Legal, Medical, Business y One son consumidores independientes. No pueden depender directamente entre sí.

### ADR-005: Todo pasa por Universal Adapter

No existe comunicación directa entre One y Core L1. El Universal Consumer Adapter es la única frontera oficial.

---

## 13. Conclusión

La fundación arquitectónica queda finalizada. La siguiente implementación se realizará en el repositorio de Punto Cero One. Esta especificación será el documento de referencia para futuras integraciones de One y servirá como base para Legal, Medical y Business.
