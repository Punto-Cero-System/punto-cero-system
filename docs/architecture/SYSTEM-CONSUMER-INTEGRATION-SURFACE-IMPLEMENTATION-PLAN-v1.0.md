# SYSTEM CONSUMER INTEGRATION SURFACE — IMPLEMENTATION PLAN v1.0

**Repositorio objetivo:** `C:\Users\darwi\punto-cero-system`
**Repositorio consumidor de referencia:** `C:\Users\darwi\puntocero-business` (no se modifica)
**Estado del plan:** Plan de arquitectura y documentación únicamente. Sin implementación de código.

---

## 1. Resumen ejecutivo

Este plan define la hoja de ruta para convertir la superficie de integración de Punto Cero System en una capacidad operativa, reutilizable y común para todos los consumidores del ecosistema (Legal, Medical, Business, One, System AI y futuros).

La investigación previa confirmó que System dispone de contratos y componentes definidos, pero ninguno demuestra una conexión operativa completa con consumidores reales. Los componentes existen como código foundation/no-op/simulado, pero faltan: transporte real, servidor de puente operativo, registro remoto efectivo, y un contrato público de `CoreContextSource`.

El plan conserva la arquitectura aprobada: **System Core L1 gobierna**. Los consumidores operan sus propios dominios. Universal Adapter normaliza e integra. No se crean gateways independientes por vertical. No se duplica responsabilidad de Core L1.

Este documento es exclusivamente de planificación. No modifica código, contratos, interfaces, tests, configuraciones ni manifiestos.

---

## 2. Estado actual validado

Se inspeccionaron los siguientes paquetes y se confirmó su estado real:

### 2.1 `packages/runtime-contracts`

**Archivos clave:**
- `typescript/models.ts` — Interfaces `RuntimeIdentity`, `RuntimeContext`, `RuntimeAuthorization`, `RuntimeCapability`, `RuntimeAudit`, `RuntimeNotification`, `RuntimeExecution`, `RuntimeRequest`, `RuntimeResponse`. Constante `CONTRACT_VERSION = '1.0.0'`. Enums `IdentityState`, `ExecutionStage`, `ExecutionStatus`, `AuthorizationDecision`, `ConsumerType`, `CapabilityState`, `AdmissionOutcome`.
- `schemas/runtime-*.json` — 9 esquemas JSON (execution, identity, authorization, capability, context, notification, request, response, audit).
- `python/models.py` — Modelo Python equivalente.

**Estado:** Especificación de contratos neutrales. No hay implementación de transporte, servidor ni cliente operativo. Los esquemas JSON existen pero no están vinculados a un runtime ejecutado.

### 2.2 `packages/core-client`

**Archivos clave:**
- `src/client/index.ts` — Interfaz `CoreClient` y clase `CoreClientImpl`. Método `initialize()` simula conexión (`await Promise.resolve()` → `status = 'connected'`). No hay transporte real.
- `src/communication/interface.ts` — `CommunicationInterface.send<T>()` retorna `{ success: true, result: null }`. Placeholder documentado.
- `src/validators/contract.ts` — Validadores estáticos de compatibilidad con contracts 0.1.0. No modifican contratos.
- `src/index.ts` — Exporta `CoreClientConfig`, `CoreResponse`, `Request`, `Response`. Versión `0.2.0-next`.

**Estado:** Cliente simulado. Sin conexión real a Core L1. `InternalCommunication` es placeholder explícito.

### 2.3 `packages/universal-adapter`

**Archivos clave:**
- `src/models/ConsumerAdapter.ts` — Interfaz `ConsumerAdapter` (`initialize`, `getMetadata`, `getCapabilities`, `getStatus`). Tipos `ConsumerMetadata`, `Capability`, `CapabilitySet`, `ConsumerStatus` (`registered` | `validated` | `available` | `connected` | `rejected` | `disconnected`).
- `src/models/AdapterModels.ts` — `AdapterRequest` y `AdapterResponse`.
- `src/adapter/DefaultUniversalAdapter.ts` — Implementa `ConsumerAdapter`. Estados conceptuales, no-op. Sin conexión real.
- `src/transport/RuntimeBridgeClient.ts` — `fetch POST ${baseUrl}/runtime/v1/execute`. `health()` y `version()` también disponibles.
- `src/transport/AdapterRuntimeMapper.ts` — `toRuntimeRequest()` y `toAdapterResponse()`. Traduce `AdapterRequest` ↔ `RuntimeRequest`.

**Estado:** Foundation layer. `DefaultUniversalAdapter` es no-op. `RuntimeBridgeClient` apunta a servidor Python no levantado.

### 2.4 `packages/context-engine`

**Archivos clave:**
- `src/models/Identity.ts` — `IdentityUniversal` + `createIdentityUniversal()`. Referencia-only, sin auth, sin persistencia.
- `src/models/Authorization.ts` — `CapabilityUniversal` (tipos system-owned), `AuthorizationContext`, `AuthorizationEvaluation`, `AuthorizationResult`, `AuthorizationDecision`.
- `src/models/ContextRuntime.ts` — `SystemContext` + `createContextRuntime(identity, tenant)`. Valida relación identity-tenancy.
- `src/models/UniversalContext.ts` — `UniversalContext` + `createUniversalContext(options)`. Incluye `vertical`, `consumer`, `capabilities`. Alias `OneContext = UniversalContext`.
- `src/models/SystemContext.ts` — `SystemContext` compuesto (identity, organization, workspace, license).
- `src/resolver/index.ts` — `DefaultResolver` (no-op, retorna `null`). Exporta resolvers de organization, workspace, membership, license, entitlement.

**Estado:** Modelos y factories locales. No hay transporte remoto ni verificación contra Core externo.

### 2.5 `packages/consumer-registry`

**Archivos clave:**
- `src/models/ConsumerUniversal.ts` — `consumerId`, `consumerType` (`'legal' | 'medical' | 'business' | 'One'`), `consumerName`, `status`, `version`, `registeredAt`, `capabilities`, `consumerStatus?`, `certification?`.
- `src/models/createConsumerUniversal.ts` — Factory con validación de tipos aprobados.
- `src/models/ConsumerStatus.ts` — `DEVELOPMENT | TESTING | CERTIFIED | PRODUCTION | BLOCKED`.
- `src/models/CertificationStatus.ts` — `CertificationCheck`, `CertificationStatus`, `CertificationResult`.
- `src/registry/index.ts` — Interfaz `ConsumerRegistry` (8 métodos) + `DefaultConsumerRegistry` (Map in-memory).
- `src/certification/CertificationEngine.ts` — `evaluate()`, `toStatus()`, `canPromoteToProduction()`.
- `src/authorization/AuthorizationEngine.ts` — `authorizeCore()` con validación de identidad, organización, workspace, licencia, entitlement, assignment. Fall-closed por defecto.

**Estado:** Registro in-memory conceptual. Sin persistencia. Sin comunicación remota. `DefaultConsumerRegistry.validateConsumer()` retorna decisión placeholder.

### 2.6 `packages/runtime-bridge` (Python)

**Archivos clave:**
- `src/bridge/contract.py` — `BridgeRequest`, `BridgeResponse`, `BridgeHealth`, `RuntimeBridge` (Protocol), `BridgeHandler`.
- `src/bridge/runtime_bridge.py` — `RuntimeBridgeImpl` con handler inyectable, fail-closed.
- `src/transports/http.py` — `HTTPTransport` con `ThreadingHTTPServer`. Expone `POST /runtime/v1/execute`, `GET /runtime/v1/health`, `GET /runtime/v1/version`.
- `src/transports/config.py` — `CONTRACT_VERSION = "1.0.0"`, `API_VERSION = "v1"`, `DEFAULT_PORT = 0`.

**Estado:** Biblioteca Python independiente del monorepo TypeScript. No hay evidencia de servidor levantado. Antecedente: POST `/runtime/v1/execute` → HTTP 000, respuesta vacía.

### 2.7 Paquetes no encontrados

| Paquete buscado | Existe | Comentario |
|-----------------|--------|------------|
| `packages/capability` | No | Los tipos de capacidad están en `context-engine` y `consumer-registry` |
| `packages/authorization` | No | Los tipos de autorización están en `context-engine` y `consumer-registry` |
| `packages/identity` | No | Los tipos de identidad están en `context-engine` |

---

## 3. Arquitectura objetivo

```
SYSTEM CORE L1 (Autoridad global)
    │
    ├── Identity:    IdentityUniversal, createIdentityUniversal()
    ├── Authorization: CapabilityUniversal, AuthorizationEngine, AuthorizationDecision
    ├── Capability:  CapabilityUniversal, RuntimeCapability
    ├── Context:     SystemContext, UniversalContext, createContextRuntime(), createUniversalContext()
    └── Consumer Registry: ConsumerRegistry, DefaultConsumerRegistry, CertificationEngine
            │
            ▼
UNIVERSAL CONSUMER ADAPTER (Integración contractual compartida)
    │
    ├── RuntimeBridgeClient:  fetch POST /runtime/v1/execute
    ├── AdapterRuntimeMapper: toRuntimeRequest(), toAdapterResponse()
    ├── ConsumerAdapter:      Interface de adaptador universal
    └── DefaultUniversalAdapter: Implementación foundation (no-op)
            │
            ▼
RUNTIME BRIDGE (Transporte operativo)
    │
    ├── HTTPTransport:  Servidor /runtime/v1/execute, /runtime/v1/health, /runtime/v1/version
    ├── RuntimeBridgeImpl: Fail-closed, handler inyectable
    └── AdapterConnection: Conexión neutral bridge ↔ adapter
            │
            ▼
CONSUMIDORES L2 (Business, Medical, One, Legal, System AI, futuros)
    │
    ├── Business Adapter (implementa CoreConsumer, registra CoreContextSource)
    ├── Medical Adapter
    ├── One Adapter
    ├── Legal Adapter (Reference Adapter)
    └── System AI Adapter
```

### Principios arquitectónicos preservados

1. **System Core L1 gobierna** identidad, autorización, capabilities, contexto y Consumer Registry.
2. **Universal Adapter proporciona integración contractual compartida.** No duplica Core L1.
3. **Los Consumer Adapters traducen contratos.** Cada vertical conserva su dominio.
4. **Runtime ejecuta flujos autorizados.** No sustituye al Core.
5. **System AI no sustituye al Core.** Consume capacidades y contexto autorizados.
6. **Business no se convierte en Core.** Opera su dominio comercial.
7. **One sigue siendo consumidor social/comunitario L2.** No se convierte en workspace profesional.
8. **Una sola superficie universal de integración.** No gateways independientes por vertical.

---

## 4. Contratos existentes reutilizables

| Contrato | Archivo | Versión | Uso en la arquitectura objetivo |
|----------|---------|---------|--------------------------------|
| `RuntimeRequest` / `RuntimeResponse` | `packages/runtime-contracts/typescript/models.ts` | 1.0.0 | Contrato canónico entre adapter y runtime |
| `RuntimeIdentity` | `packages/runtime-contracts/typescript/models.ts` | 1.0.0 | Identidad verificada en respuesta de runtime |
| `RuntimeContext` | `packages/runtime-contracts/typescript/models.ts` | 1.0.0 | Contexto entregado al consumidor |
| `RuntimeAuthorization` | `packages/runtime-contracts/typescript/models.ts` | 1.0.0 | Decisión ALLOW/DENY/UNKNOWN con scopes |
| `RuntimeCapability` | `packages/runtime-contracts/typescript/models.ts` | 1.0.0 | Capability resuelta con estado |
| `ConsumerAdapter` | `packages/universal-adapter/src/models/ConsumerAdapter.ts` | 0.1.0 | Interfaz que implementan los adaptadores de consumidor |
| `AdapterRequest` / `AdapterResponse` | `packages/universal-adapter/src/models/AdapterModels.ts` | 0.1.0 | Modelo de entrada/salida del adapter |
| `CoreClient` | `packages/core-client/src/client/index.ts` | 0.2.0-next | Interfaz de cliente hacia Core L1 (evolucionar) |
| `CommunicationInterface` | `packages/core-client/src/communication/interface.ts` | — | Abstracción de transporte (evolucionar a real) |
| `ConsumerUniversal` | `packages/consumer-registry/src/models/ConsumerUniversal.ts` | 0.1.0 | Modelo de consumidor registrado |
| `ConsumerRegistry` | `packages/consumer-registry/src/registry/index.ts` | 0.1.0 | Interfaz de registro (evolucionar a remoto) |
| `UniversalContext` | `packages/context-engine/src/models/UniversalContext.ts` | 0.1.0 | Contexto universal para consumidores |
| `SystemContext` | `packages/context-engine/src/models/ContextRuntime.ts` | 0.1.1 | Contexto compuesto Identity + Tenant |

## 5. Contratos nuevos o evoluciones necesarios

### 5.1 `CoreContextSource` (nuevo)

| Campo | Valor |
|-------|-------|
| Propósito | Fuente inyectable que entrega el `CoreContext` resuelto por System Core L1 al consumidor |
| Responsable | System Core L1 (context-engine) |
| Consumidor | Consumer Adapters (Business, Medical, One, etc.) vía `setCoreContextSource()` |
| Datos de entrada | `consumerId`, `consumerType`, `capability`, `contextId` |
| Datos de salida | `CoreContextPayload` (identity, organization, workspace, license, capability, verified) |
| Validaciones | consumerId registrado, identidad verificada, capability autorizada, contexto no expirado |
| Errores | `CORE_SOURCE_NOT_REGISTERED`, `CONSUMER_NOT_REGISTERED`, `IDENTITY_NOT_VERIFIED`, `CAPABILITY_NOT_AUTHORIZED` |
| Versionado | 1.0.0, alineado con `CONTRACT_VERSION` de runtime-contracts |
| Compatibilidad | No rompe `ConsumerAdapter` existente. Se añade como capacidad opcional |
| Límites de autoridad | Solo System Core L1 puede registrar una `CoreContextSource` válida |

### 5.2 `CoreContextPayload` (evolución de `UniversalContext`)

| Campo | Valor |
|-------|-------|
| Propósito | Estructura de contexto autorizado entregada por Core al consumidor |
| Responsable | System Core L1 |
| Hereda de | `UniversalContext` (context-engine) |
| Campos adicionales | `verified: boolean`, `authorization: RuntimeAuthorization`, `capabilities: RuntimeCapability[]`, `expiresAt: string` |

### 5.3 `setCoreContextSource(source: CoreContextSource): void` (nuevo)

| Campo | Valor |
|-------|-------|
| Propósito | Registrar una fuente de contexto del Core en el adaptador universal |
| Responsable | Universal Adapter |
| Consumidor | Consumer Adapters durante su inicialización |
| Datos de entrada | Implementación de `CoreContextSource` |
| Datos de salida | `void` |
| Validaciones | source no null, source.implements CoreContextSource interface |
| Errores | `INVALID_CONTEXT_SOURCE`, `SOURCE_ALREADY_REGISTERED` |
| Versionado | 1.0.0 |

### 5.4 `validateCoreContextPayload(payload: CoreContextPayload): ValidationResult` (nuevo)

| Campo | Valor |
|-------|-------|
| Propósito | Validar integridad y versión del contexto recibido de Core |
| Responsable | Universal Adapter o context-engine |
| Consumidor | Consumer Adapters antes de usar el contexto |
| Datos de entrada | `CoreContextPayload` |
| Datos de salida | `ValidationResult` (valid, errors, details) |
| Validaciones | contract_version coincide, identity_reference presente, authorization.decision !== UNKNOWN, expiresAt futuro |
| Errores | `INVALID_PAYLOAD_STRUCTURE`, `CONTRACT_VERSION_MISMATCH`, `EXPIRED_CONTEXT` |
| Versionado | 1.0.0 |

### 5.5 Registro remoto de consumidores

| Campo | Valor |
|-------|-------|
| Propósito | Registro efectivo de un consumidor ante System Consumer Registry con persistencia o mecanismo oficial |
| Responsable | Consumer Registry (evolución de `DefaultConsumerRegistry`) |
| Consumidor | Universal Adapter, Consumer Adapters |
| Datos de entrada | `ConsumerUniversal` |
| Datos de salida | `ConsumerUniversal | null` + `ConsumerValidationResult` |
| Validaciones | consumerType aprobado, consumerName requerido, capabilities declarativas, consumerId único |
| Errores | `CONSUMER_ALREADY_REGISTERED`, `INVALID_CONSUMER_TYPE`, `VALIDATION_FAILED` |
| Versionado | 1.0.0 |

### 5.6 Contratos de Runtime Handshake

| Contrato | Propósito |
|----------|-----------|
| `HandshakeRequest` | Identificación del consumidor, solicitud de verificación de registro, identidad, autorización, capabilities, contexto |
| `HandshakeResponse` | `status: 'success' | 'failed' | 'error'`, `consumerId`, `contextAvailable`, `canOperate`, `error?`, `snapshotStatus`, `timestamp` |
| `HandshakeError` | `code`, `message`, `recoverable: boolean` |

---

## 6. Responsabilidades por paquete

| Paquete | Responsabilidad actual | Responsabilidad objetivo | Cambio |
|---------|----------------------|------------------------|--------|
| `runtime-contracts` | Especificación de contratos neutrales | Contratos públicos versionados para handshake, contexto, autorización | Añadir `HandshakeRequest`, `HandshakeResponse`, `CoreContextPayload` |
| `core-client` | Cliente simulado hacia Core L1 | Cliente real de integración con transporte operativo | Evolucionar `CommunicationInterface` a implementación real |
| `context-engine` | Modelos de identidad, autorización, contexto locales | Proveedor de `CoreContextSource`, contexto autorizado, validación de integridad | Añadir `CoreContextSource` interface, `validateCoreContextPayload()` |
| `consumer-registry` | Registro in-memory conceptual | Registro remoto efectivo, certificación, activación/bloqueo | Evolucionar `DefaultConsumerRegistry` a persistencia respaldada por System |
| `universal-adapter` | Foundation no-op, `RuntimeBridgeClient` sin servidor | Integración contractual compartida, `setCoreContextSource()`, validación de respuestas | Añadir `CoreContextSource` registro, `validateCoreContextPayload()` |
| `runtime-bridge` | Biblioteca Python, servidor no levantado | Transporte operativo, servidor HTTP en `/runtime/v1/execute` | Levantar servidor, demostrar handshake exitoso |

## 7. Fronteras de autoridad

| Autoridad | Posee | No debe poseer |
|-----------|-------|----------------|
| System Core L1 | Identidad global, autorización global, capabilities de plataforma, contexto global, Consumer Registry, licencias, políticas de acceso, gobierno del runtime | Datos de dominio vertical, operaciones de negocio de consumidores, gateways independientes |
| Universal Adapter | Normalización de solicitudes, traducción de contratos, comunicación con runtime, validación de respuestas, entrega de información al consumidor | Creación de identidad, aplicación de políticas de autorización, sustitución de Core L1 |
| Consumer Adapters (Business, Medical, One, Legal, System AI) | Datos de dominio, modelos propios, operaciones, reglas de negocio, workflows, permisos internos específicos | Identidad global, autorización global, contexto global, Consumer Registry, gateway global |

**Regla:** Ninguna vertical implementa o sustituye System Core L1. Ninguna vertical crea su propio gateway global de identidad, autorización o contexto.

---

## 8. Bloques de implementación

### B5 — Authorization and Capability Enforcement

| Campo | Valor |
|-------|-------|
| Objetivo | Aplicación real de políticas de autorización y resolución de capabilities |
| Paquetes involucrados | `context-engine`, `consumer-registry` |
| Archivos candidatos | `context-engine/src/models/Authorization.ts` (`AuthorizationEngine.authorizeCore()` con reglas reales), `consumer-registry/src/authorization/AuthorizationEngine.ts` (integración con registro) |
| Dependencias | `runtime-contracts`, `consumer-registry` |
| Contratos requeridos | `AuthorizationDecision` (`ALLOW`/`DENY`/`UNKNOWN`), `RuntimeAuthorization` |
| Pruebas necesarias | Tests de decisión ALLOW/DENY, tests de validación de reglas, tests de capability resuelta |
| Criterios de aceptación | `authorizeCore()` retorna decisión basada en reglas Core, no placeholder |
| Riesgos | Autorización sin Core real que valide políticas |
| Componentes intactos | `CapabilityUniversal` tipos system-owned |

### B6 — Runtime Bridge Operationalization

| Campo | Valor |
|-------|-------|
| Objetivo | Transporte y ejecución reales entre Universal Adapter y Runtime Bridge |
| Paquetes involucrados | `runtime-bridge`, `universal-adapter`, `runtime-contracts` |
| Archivos candidatos | `runtime-bridge/src/transports/http.py` (servidor levantado), `universal-adapter/src/transport/RuntimeBridgeClient.ts` (conexión verificada) |
| Dependencias | `runtime-contracts` v1.0.0 |
| Contratos requeridos | `RuntimeRequest`, `RuntimeResponse`, endpoint `/runtime/v1/execute` |
| Pruebas necesarias | Health check exitoso, handshake exitoso, prueba de carga ligera, manejo de errores |
| Criterios de aceptación | Servidor puente responde `200 OK` a `/runtime/v1/health`, `execute()` retorna `RuntimeResponse` con `success: true` |
| Riesgos | Puente Python separado del monorepo TypeScript, sin evidencia previa de operación |
| Componentes intactos | `BridgeRequest`, `BridgeResponse`, `BridgeHealth` (contract.py) |

### B7 — Runtime Handshake

| Campo | Valor |
|-------|-------|
| Objetivo | Protocolo completo de conexión: identificación, verificación, autorización, entrega de contexto |
| Paquetes involucrados | Todos los anteriores + `universal-adapter` |
| Archivos candidatos | Nuevo módulo de handshake en `universal-adapter` o `core-client` |
| Dependencias | B1-B6 completados |
| Contratos requeridos | `HandshakeRequest`, `HandshakeResponse`, `HandshakeError` |
| Pruebas necesarias | Handshake end-to-end exitoso, rechazado para consumidor no autorizado, trazabilidad del resultado |
| Criterios de aceptación | `executeRuntimeHandshake()` retorna `status: success`, `contextAvailable: true`, `canOperate: true`, evidencia auditable |
| Riesgos | Sin entorno Core disponible para validación completa |
| Componentes intactos | Ninguno de los existentes se elimina |

### B8 — Consumer Integration Certification

| Campo | Valor |
|-------|-------|
| Objetivo | Certificación de consumidores con evidencia verificable |
| Paquetes involucrados | `consumer-registry`, `universal-adapter`, `context-engine` |
| Archivos candidatos | `consumer-registry/src/certification/CertificationEngine.ts` (evolucionar con evidencia de handshake), `universal-adapter` (reporte de certificación) |
| Dependencias | B1-B7 completados |
| Contratos requeridos | `CertificationStatus`, `CertificationResult`, `canPromoteToProduction()` |
| Pruebas necesarias | Tests de certificación, tests de promoción a producción, tests de bloqueo |
| Criterios de aceptación | Consumidor certificado con `consumerStatus: CERTIFIED`, `canPromoteToProduction(): true`, evidencia de handshake exitoso |
| Riesgos | Certificación sin evidencia de conexión real |
| Componentes intactos | `CertificationEngine.evaluate()`, `ConsumerStatus` |

---

## 9. Dependencias y secuencia

```
B1 (Contract Foundation)
    │
    ▼
B2 (Core Integration Client) ──┐
    │                          │
     │                          │
    ▼                          │
B3 (Context Delivery)          │
    │                          │
    ▼                          │
B4 (Consumer Registry Runtime)─┤
    │                          │
    ▼                          │
B5 (Authorization & Capability)├┼──► B7 (Runtime Handshake)
    │                          │    │
    ▼                          │    ▼
B6 (Runtime Bridge Op.) ───────┴──► B8 (Consumer Certification)

**Orden de ejecución:** B1 → B2 → B3 → B4 → B5 → B6 → B7 → B8

**Justificación del orden:**
- B1 debe ir primero porque define los contratos que todos los demás bloques consumen.
- B2 y B3 pueden ir en paralelo después de B1, pero B3 depende de B4 (registro de consumidores).
- B6 (puente operativo) debe estar antes de B7 (handshake completo).
- B8 es el último porque requiere evidencia de todos los bloques anteriores.

## 10. Estrategia de pruebas

| Tipo de prueba | Alcance | Ejemplo | Criterio de éxito |
|---------------|---------|---------|-------------------|
| Unitaria | Paquetes individuales | `CertificationEngine.evaluate()` con checks conocidos | Resultado determinista según reglas definidas |
| Integración | Entre paquetes | `Universal Adapter` → `RuntimeBridgeClient` → `Runtime Bridge` | Mensaje entregado y respuesta recibida |
| Runtime | Puente y servidor | Servidor `HTTPTransport` levantado, `POST /runtime/v1/execute` | `200 OK`, `RuntimeResponse` válida |
| Handshake | Flujo completo end-to-end | Consumidor → Adapter → Bridge → Core → Respuesta | `status: success`, `contextAvailable: true`, `canOperate: true` |
| Certificación | Evidencia verificable | `CertificationEngine` + handshake exitoso | `consumerStatus: CERTIFIED`, `canPromoteToProduction(): true` |

**Regla crítica:** Un método que devuelve `success` de forma simulada no constituye evidencia de conexión real. Toda prueba de runtime debe demostrar transporte operativo y respuesta no placeholder.

## 11. Estrategia de adopción de consumidores

| Consumidor | Cómo se conecta | Qué reutiliza | Qué implementa propio |
|------------|-----------------|---------------|----------------------|
| **Business** (referencia) | `RuntimeBridgeClient` + `CoreContextSource` | `AdapterRequest/AdapterResponse`, `RuntimeRequest/Response`, `ConsumerUniversal` | Dominio comercial, capacidades `business.X` |
| **Medical** | Idéntico patrón | Contratos universales, adapter interface | Dominio médico, capacidades `medical.X` |
| **One** | Idéntico patrón | Contratos universales, adapter interface | Dominio social/comunitario, capacidades `one.X` |
| **Legal** | Idéntico patrón (Reference Adapter) | Contratos universales, adapter interface | Dominio jurídico, capacidades `legal.X` |
| **System AI** | Idéntico patrón | Contratos universales, adapter interface | Capacidades de IA autorizadas, sin autoridad de Core |

**Regla:** Un solo patrón de integración para todos. No se crean contratos exclusivos por vertical. No se duplican responsabilidades de Core L1.

---
    ▼                          │
B3 (Context Delivery)          │
    │                          │
    ▼                          │
B4 (Consumer Registry Runtime)─┤
    │                          │
    ▼                          │
B5 (Authorization & Capability)├┼──► B7 (Runtime Handshake)
    │                          │    │
    ▼                          │    ▼
B6 (Runtime Bridge Op.) ───────┴──► B8 (Consumer Certification)
```

**Orden de ejecución:** B1 → B2 → B3 → B4 → B5 → B6 → B7 → B8

**Justificación del orden:**
- B1 debe ir primero porque define los contratos que todos los demás bloques consumen.
- B2 y B3 pueden ir en paralelo después de B1, pero B3 depende de B4 (registro de consumidores).
- B6 (puente operativo) debe estar antes de B7 (handshake completo).
- B8 es el último porque requiere evidencia de todos los bloques anteriores.

## 12. Riesgos identificados
## Decisiones arquitectónicas resumidas

1. **Reutilizar** `runtime-contracts` v1.0.0 como capa de contratos canónicos para handshake y runtime.
2. **Evolucionar** `universal-adapter` para incluir `setCoreContextSource()` y `validateCoreContextPayload()`, sin eliminar `DefaultUniversalAdapter` (se mantiene como foundation).
3. **No crear** gateways independientes por vertical. Un solo patrón de integración para todos los consumidores.
4. **No duplicar** contratos de ejecución existentes en `contracts/foundation`. Consolidar en `runtime-contracts`.
5. **System Core L1 permanece como autoridad única** de identidad, autorización, capabilities y contexto.

---

**Ruta del documento:** `C:\\Users\\darwi\\punto-cero-system\\docs\\architecture\\SYSTEM-CONSUMER-INTEGRATION-SURFACE-IMPLEMENTATION-PLAN-v1.0.md`

**Próximo paso:** Esperar autorización expresa antes de iniciar cualquier implementación.

| Riesgo | Gravedad | Mitigación |
|--------|----------|------------|
| No hay servidor de Runtime Bridge operativo | Alta | B6 debe levantar y verificar el servidor antes de B7 |
| `CoreContextSource` no existe en System | Alta | B1 debe definir el contrato antes de cualquier implementación |
| Duplicación de contratos de ejecución (contracts/foundation vs runtime-contracts) | Media | B1 debe consolidar en un único contrato canónico |
| Autorización sin Core real que valide políticas | Media | B5 debe requerir evidencia de decisión basada en reglas Core, no placeholder |
| Consumer Registry solo in-memory | Media | B4 debe evolucionar a persistencia respaldada por System |
| Certificación sin evidencia de conexión real | Alta | B8 debe exigir handshake exitoso previo |
| Paquetes `capability`, `authorization`, `identity` no existen como directorios independientes | Baja | No es bloqueante; sus tipos viven en `context-engine` y `consumer-registry` |

## 13. Criterios de certificación

Un consumidor se considera certificado para operar conectado a System cuando se cumple **todo** lo siguiente:

1. `ConsumerRegistry.getConsumer(consumerId)` retorna el consumidor con `status: 'active'`.
2. `consumer.consumerStatus` es `'CERTIFIED'` o `'PRODUCTION'`.
3. `CertificationEngine.canPromoteToProduction(result)` retorna `true`.
4. `executeRuntimeHandshake()` retorna `status: 'success'`, `contextAvailable: true`, `canOperate: true`.
5. Existe evidencia auditable del handshake (timestamp, execution_id, contrato versionado).
6. `CoreContextSource` está registrada y entrega `CoreContextPayload` con `verified: true`.
7. No hay errores de `CORE_SOURCE_NOT_REGISTERED`, `CONSUMER_NOT_REGISTERED`, `IDENTITY_NOT_VERIFIED`.

## 14. Próxima tarea concreta recomendada


## 12. Riesgos identificados

| Riesgo | Gravedad | Mitigación |
|--------|----------|------------|
| No hay servidor de Runtime Bridge operativo | Alta | B6 debe levantar y verificar el servidor antes de B7 |
| `CoreContextSource` no existe en System | Alta | B1 debe definir el contrato antes de cualquier implementación |
| Duplicación de contratos de ejecución (contracts/foundation vs runtime-contracts) | Media | B1 debe consolidar en un único contrato canónico |
| Autorización sin Core real que valide políticas | Media | B5 debe requerir evidencia de decisión basada en reglas Core, no placeholder |
| Consumer Registry solo in-memory | Media | B4 debe evolucionar a persistencia respaldada por System |
| Certificación sin evidencia de conexión real | Alta | B8 debe exigir handshake exitoso previo |
| Paquetes `capability`, `authorization`, `identity` no existen como directorios independientes | Baja | No es bloqueante; sus tipos viven en `context-engine` y `consumer-registry` |

## 13. Criterios de certificación

Un consumidor se considera certificado para operar conectado a System cuando se cumple **todo** lo siguiente:

1. `ConsumerRegistry.getConsumer(consumerId)` retorna el consumidor con `status: 'active'`.
2. `consumer.consumerStatus` es `'CERTIFIED'` o `'PRODUCTION'`.
3. `CertificationEngine.canPromoteToProduction(result)` retorna `true`.
4. `executeRuntimeHandshake()` retorna `status: 'success'`, `contextAvailable: true`, `canOperate: true`.
5. Existe evidencia auditable del handshake (timestamp, execution_id, contrato versionado).
6. `CoreContextSource` está registrada y entrega `CoreContextPayload` con `verified: true`.
7. No hay errores de `CORE_SOURCE_NOT_REGISTERED`, `CONSUMER_NOT_REGISTERED`, `IDENTITY_NOT_VERIFIED`.

## 14. Próxima tarea concreta recomendada

**Ejecutar el Bloque B1 (Contract Foundation):** Definir y documentar los contratos oficiales `CoreContextSource`, `CoreContextPayload`, `validateCoreContextPayload()`, `setCoreContextSource()`, `HandshakeRequest`, `HandshakeResponse` en el repositorio System, reutilizando `runtime-contracts` como capa base y sin modificar contratos existentes de `packages/contracts` v0.1.0.

Este bloque es prerequisite para todos los demás y no modifica código existente, solo añade contratos documentados y tipados.

**No comenzar la implementación. Esperar autorización expresa después de entregar este plan.**

---

## Decisiones arquitectónicas resumidas

1. **Reutilizar** `runtime-contracts` v1.0.0 como capa de contratos canónicos para handshake y runtime.
2. **Evolucionar** `universal-adapter` para incluir `setCoreContextSource()` y `validateCoreContextPayload()`, sin eliminar `DefaultUniversalAdapter` (se mantiene como foundation).
3. **No crear** gateways independientes por vertical. Un solo patrón de integración para todos los consumidores.
4. **No duplicar** contratos de ejecución existentes en `contracts/foundation`. Consolidar en `runtime-contracts`.
5. **System Core L1 permanece como autoridad única** de identidad, autorización, capabilities y contexto.

---

**Ruta del documento:** `C:\Users\darwi\punto-cero-system\docs\architecture\SYSTEM-CONSUMER-INTEGRATION-SURFACE-IMPLEMENTATION-PLAN-v1.0.md`

**Próximo paso:** Esperar autorización expresa antes de iniciar cualquier implementación.
**Ejecutar el Bloque B1 (Contract Foundation):** Definir y documentar los contratos oficiales `CoreContextSource`, `CoreContextPayload`, `validateCoreContextPayload()`, `setCoreContextSource()`, `HandshakeRequest`, `HandshakeResponse` en el repositorio System, reutilizando `runtime-contracts` como capa base y sin modificar contratos existentes de `packages/contracts` v0.1.0.

Este bloque es prerequisite para todos los demás y no modifica código existente, solo añade contratos documentados y tipados.

**No comenzar la implementación. Esperar autorización expresa después de entregar este plan.**

---

## Decisiones arquitectónicas resumidas

1. **Reutilizar** `runtime-contracts` v1.0.0 como capa de contratos canónicos para handshake y runtime.
2. **Evolucionar** `universal-adapter` para incluir `setCoreContextSource()` y `validateCoreContextPayload()`, sin eliminar `DefaultUniversalAdapter` (se mantiene como foundation).
3. **No crear** gateways independientes por vertical. Un solo patrón de integración para todos los consumidores.
4. **No duplicar** contratos de ejecución existentes en `contracts/foundation`. Consolidar en `runtime-contracts`.
5. **System Core L1 permanece como autoridad única** de identidad, autorización, capabilities y contexto.

---

**Ruta del documento:** `C:\Users\darwi\punto-cero-system\docs\architecture\SYSTEM-CONSUMER-INTEGRATION-SURFACE-IMPLEMENTATION-PLAN-v1.0.md`

**Próximo paso:** Esperar autorización expresa antes de iniciar cualquier implementación.