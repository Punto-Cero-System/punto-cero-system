# SYSTEM RUNTIME SHARED CONTRACT DESIGN — Punto Cero System

> Diseño de la capa de contrato compartido entre System Runtime (Python) y
> Universal Consumer Adapter (TypeScript). Sin implementación. Sin transporte.
> Estado: PROPUESTA (pendiente de aprobación).

## 1. Objetivo

Definir una capa de contrato **neutral** que permita que System Runtime (Python)
y Universal Consumer Adapter (TypeScript) compartan definiciones de tipos y
estructuras sin depender uno del otro ni de implementaciones concretas.

El contrato es el **único** punto de acuerdo entre Python y TypeScript. Ambos
lados implementan/parsean el contrato; ninguno importa del otro.

## 2. Principios

1. **Neutralidad de lenguaje:** el contrato se define en un formato que ambos
   lenguajes pueden consumir (JSON Schema / OpenAPI / protobuf). Python genera
   y valida con Pydantic; TypeScript genera y valida con zod/io-ts o interfaces.
2. **Unidireccionalidad:** System Runtime produce; Adapter consume y traduce.
   El Adapter nunca modifica el contrato.
3. **Fail-closed:** campos obligatorios, validación estricta, sin valores por
   defecto implícitos para datos críticos.
4. **Sin lógica de negocio:** el contrato solo describe estructuras.
5. **Sin dependencias de vertical:** no menciona Legal/Medical/Business/One.
6. **Versionado:** el contrato lleva versión (`contractVersion`) para evolución
   controlada.

## 3. Arquitectura

```
┌──────────────────────────────┐
│  System Runtime (Python)      │
│  packages/system-runtime/    │
│  └── src/system_runtime/     │
└──────────────┬───────────────┘
               │ produce ExecutionResult
               ▼
┌──────────────────────────────┐
│  Shared Runtime Contract      │  <- NUEVO (BLOQUE 9A propuesta)
│  (paquete neutral)           │
│  - schemas (JSON Schema)     │
│  - types Python (Pydantic)   │
│  - types TypeScript          │
└──────────────┬───────────────┘
               │ consume ExecutionResult
               ▼
┌──────────────────────────────┐
│  Universal Consumer Adapter  │
│  packages/universal-adapter/  │
│  (TypeScript)                │
└──────────────┬───────────────┘
               │ produce AdapterResponse
               ▼
┌──────────────────────────────┐
│  Consumers (Legal/Medical/   │
│  Business/One)               │
└──────────────────────────────┘
```

### Ubicación propuesta

Opción recomendada: **nuevo paquete `packages/runtime-contracts/`** (neutral,
paralelo a `contracts/` y `system-runtime/`):

```
packages/runtime-contracts/
├── schemas/              (JSON Schema / OpenAPI)
├── python/               (Pydantic models generados)
│   └── runtime_contracts/
├── typescript/           (TS interfaces generadas)
│   └── src/
└── tests/
```

Esto mantiene la neutralidad: ni Python ni TS son dueños del contrato;
ambos lo consumen.

## 4. Modelos definidos (propuesta)

### RuntimeRequest

Equivalente a `ExecutionRequest` (System Runtime) / traduce a `AdapterRequest` (Adapter).

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `contractVersion` | string | ✅ | Versión del contrato (semver) |
| `requestId` | string | ✅ | Identificador de la solicitud |
| `consumerId` | string | ✅ | Identificador del consumidor |
| `consumerType` | enum (legal/medical/business/one) | ✅ | Tipo de consumidor |
| `contextId` | string | ✅ | Identificador de contexto |
| `capability` | string | ✅ | Capability solicitada |
| `payload` | object (opaco) | ✅ | Payload (sin interpretación) |
| `timestamp` | string (ISO-8601) | ✅ | Timestamp de la solicitud |
| `headers` | map<string,string> | ❌ | Headers opcionales |
| `referenceConsumer` | string | ❌ | Referencia del consumidor (System Runtime) |
| `referenceIdentity` | string | ❌ | Referencia de identidad (System Runtime) |
| `action` | string | ❌ | Acción (System Runtime) |
| `destination` | string | ❌ | Destinatario de notificación (System Runtime) |

### RuntimeResponse

Equivalente a `ExecutionResult` (System Runtime) / traduce a `AdapterResponse` (Adapter).

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `contractVersion` | string | ✅ | Versión del contrato |
| `requestId` | string | ✅ | Identificador de la solicitud |
| `consumerId` | string | ✅ | Identificador del consumidor |
| `capability` | string | ✅ | Capability ejecutada |
| `success` | boolean | ✅ | Éxito de la ejecución |
| `executionReference` | string | ✅ | Referencia de ejecución (System Runtime) |
| `admission` | RuntimeAdmission | ✅ | Resultado de admisión (ADMITTED/REJECTED) |
| `detention` | string (enum) \| null | ✅ | Etapa donde se detuvo (o null si completó) |
| `completed` | boolean | ✅ | Si la trayectoria completó |
| `resolved` | boolean | ✅ | Si la capacidad quedó resuelta |
| `data` | object (opaco) | ❌ | Datos de respuesta (opacos) |
| `error` | string | ❌ | Error (si falló) |
| `authorization` | RuntimeAuthorization | ✅ | Decisión de autorización |
| `consumption` | RuntimeConsumerResolution \| null | ❌ | Constancia de consumo |
| `identity` | RuntimeIdentityAffirmation \| null | ❌ | Afirmación de identidad |
| `context` | RuntimeContextResolution \| null | ❌ | Construcción de contexto |
| `capabilityResolution` | RuntimeCapabilityResolution \| null | ❌ | Resolución de capacidad |
| `auditTrail` | RuntimeAuditResolution[] | ❌ | Constancias auditadas |
| `notification` | RuntimeNotificationResolution \| null | ❌ | Comunicación de cierre |
| `timestamp` | string (ISO-8601) | ✅ | Timestamp de respuesta |

### RuntimeIdentity

Equivalente a `IdentityAffirmation` (System Runtime).

| Campo | Tipo | Obligatorio |
|---|---|---|
| `reference` | string | ✅ |
| `identified` | boolean | ✅ |

### RuntimeContext

Equivalente a `BuiltContext` / `ContextResolution` (System Runtime).

| Campo | Tipo | Obligatorio |
|---|---|---|
| `identifier` | string | ✅ |
| `consumerId` | string | ✅ |
| `identityReference` | string | ✅ |
| `outcome` | enum (READY/INVALID/INCOMPLETE/INCONSISTENT) | ✅ |

### RuntimeAuthorization

Equivalente a `AuthorizationDecision` (System Runtime).

| Campo | Tipo | Obligatorio |
|---|---|---|
| `status` | enum (UNKNOWN/ALLOW/DENY) | ✅ |
| `basis` | string | ✅ |
| `enforced` | boolean (literal false) | ✅ |
| `productive` | boolean (literal false) | ✅ |
| `action` | string | ✅ |
| `resource` | string | ✅ |

### RuntimeCapability

Equivalente a `CapabilityResolution` (System Runtime).

| Campo | Tipo | Obligatorio |
|---|---|---|
| `outcome` | enum (RESOLVED/UNKNOWN/UNAVAILABLE/INDETERMINATE/INVALID) | ✅ |
| `cause` | string | ✅ |
| `reference` | string | ✅ |
| `capabilityId` | string | ❌ (solo si RESOLVED) |
| `version` | string | ❌ (solo si RESOLVED) |
| `state` | string | ❌ (solo si RESOLVED) |

### RuntimeAudit

Equivalente a `AuditResolution` (System Runtime).

| Campo | Tipo | Obligatorio |
|---|---|---|
| `momento` | string (enum) | ✅ |
| `resultado` | string | ✅ |
| `referencia` | string | ✅ |

### RuntimeNotification

Equivalente a `NotificationResolution` (System Runtime).

| Campo | Tipo | Obligatorio |
|---|---|---|
| `outcome` | string | ✅ |
| `causa` | string | ❌ |
| `referencia` | string | ✅ |
| `destinatario` | string | ✅ |

### RuntimeExecution

Equivalente a `ExecutionStage` (System Runtime).

Enum: `GATEWAY`, `CONSUMER_REGISTRY`, `IDENTITY`, `CONTEXT`, `AUTHORIZATION`, `CAPABILITY`.

### RuntimeAdmission

Equivalente a `AdmissionResult` (System Runtime).

| Campo | Tipo | Obligatorio |
|---|---|---|
| `outcome` | enum (ADMITTED/REJECTED) | ✅ |
| `causa` | string \| null | ✅ |
| `admitida` | boolean | ✅ |

### RuntimeConsumerResolution

Equivalente a `ConsumerResolution` (System Runtime).

| Campo | Tipo | Obligatorio |
|---|---|---|
| `outcome` | enum (RESOLVED/UNKNOWN/UNAVAILABLE/INVALID) | ✅ |
| `causa` | string \| null | ✅ |
| `consumidor` | `{ identificador, estado }` \| null | ✅ |
| `resuelto` | boolean | ✅ |

## 5. Mapeo Python ↔ Contract ↔ TypeScript

| System Runtime (Python) | Shared Contract | Adapter (TypeScript) |
|---|---|---|
| `ExecutionRequest` | `RuntimeRequest` | `AdapterRequest` |
| `IdentityAffirmation` | `RuntimeIdentity` | (nuevo campo en AdapterRequest) |
| `BuiltContext` / `ContextResolution` | `RuntimeContext` | (nuevo campo en AdapterRequest/Response) |
| `AuthorizationDecision` | `RuntimeAuthorization` | `AdapterResponse.authorization` |
| `CapabilityResolution` | `RuntimeCapability` | (nuevo campo en AdapterResponse) |
| `AuditResolution` | `RuntimeAudit` | (nuevo campo en AdapterResponse) |
| `NotificationResolution` | `RuntimeNotification` | (nuevo campo en AdapterResponse) |
| `ExecutionResult` | `RuntimeResponse` | `AdapterResponse` |
| `AdmissionResult` | `RuntimeAdmission` | (nuevo campo en AdapterResponse) |
| `ConsumerResolution` | `RuntimeConsumerResolution` | (nuevo campo en AdapterResponse) |
| `ExecutionStage` | `RuntimeExecution` | (nuevo campo en AdapterResponse) |

## 6. Dependencias permitidas

### El contrato compartido PUEDE depender de:
- Ninguna dependencia de runtime (es puro: tipos + validación).
- Biblioteca estándar de cada lenguaje (Pydantic en Python, zod/io-ts en TS).
- JSON Schema / OpenAPI como formato de intercambio.

### El contrato compartido NO PUEDE depender de:
- System Runtime (Python) — el contrato es anterior a la implementación.
- Universal Adapter (TS) — el contrato es anterior a la implementación.
- Legal, Medical, Business, One.
- Core L1 (Identity, Context, etc.) — el contrato es neutral.
- Bases de datos, frameworks, transporte.

## 7. Dependencias prohibidas

```
Shared Contract  --X-->  System Runtime
Shared Contract  --X-->  Universal Adapter
Shared Contract  --X-->  Legal / Medical / Business / One
Shared Contract  --X-->  Core L1
Shared Contract  --X-->  DB / frameworks / transporte
```

El contrato es la hoja de la dependencia: nada lo importa como dependencia de
implementación; todos lo consumen.

## 8. Próximo paso (BLOQUE 9B)

Implementar el puente de transporte (HTTP o IPC) que:
1. Recibe `AdapterRequest` del consumidor.
2. Lo traduce a `ExecutionRequest` del System Runtime (usando el contrato compartido).
3. Ejecuta `CoreRuntime.ejecutar()`.
4. Traduce `ExecutionResult` a `AdapterResponse` (usando el contrato compartido).

El puente vive en una capa separada (`packages/runtime-bridge/` o similar), no
en System Runtime ni en el Adapter.

## Restricciones aplicadas

- No se movieron archivos.
- No se copió código.
- No se modificaron imports.
- No se crearon commits.
- No se crearon archivos de código (solo este documento de diseño).
- No se modificó Legal, System Runtime ni Universal Adapter.

## Estado

**PROPUESTA — pendiente de aprobación.**
No se implementará el contrato compartido hasta recibir aprobación explícita.
