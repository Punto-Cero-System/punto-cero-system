# SYSTEM RUNTIME ↔ UNIVERSAL CONSUMER ADAPTER — INTEGRATION AUDIT

> Auditoría READ ONLY. Sin cambios de código. Sin implementación.
> Estado: AUDITORÍA COMPLETADA (pendiente de decisión de implementación).

## 1. Objetivo

Auditar la frontera entre el System Runtime (Python, Core L1) y el Universal
Consumer Adapter (TypeScript, foundation) para determinar si es posible
conectarlos sin romper la arquitectura certificada, y documentar las brechas.

## 2. Arquitectura actual

```
┌─────────────────────────────────────┐
│  System Runtime (Python)            │
│  packages/system-runtime/src/       │
│  system_runtime/                    │
│    ├── gateway/                     │
│    ├── consumer_registry/           │
│    ├── identity/                    │
│    ├── context/                     │
│    ├── authorization/               │
│    ├── capability/                  │
│    ├── audit/                       │
│    ├── notification/                │
│    └── integration/ (CoreRuntime)   │
└──────────────┬──────────────────────┘
               │  (sin puente hoy)
               ▼
┌─────────────────────────────────────┐
│  Universal Consumer Adapter (TS)    │
│  packages/universal-adapter/src/     │
│    ├── adapter.ts                   │
│    ├── adapter/DefaultUniversalAdapter.ts │
│    └── models/                      │
└──────────────┬──────────────────────┘
               │  (sin conexión real)
               ▼
┌─────────────────────────────────────┐
│  Consumers (Legal / Medical /       │
│  Business / One)                    │
└─────────────────────────────────────┘
```

No existe hoy un puente entre System Runtime (Python) y el Universal Adapter (TS).
Ambos están certificados de forma independiente.

## 3. Auditoría System Runtime (salida)

### Punto de salida real
`system_runtime.integration.runtime.CoreRuntime.ejecutar(peticion)` devuelve
`ExecutionResult` con los siguientes campos:

| Campo | Tipo | Descripción |
|---|---|---|
| `referencia_ejecucion` | `str` | referencia de la solicitud |
| `admision` | `AdmissionResult` | determinación de Gateway (ADMITTED/REJECTED) |
| `consumo` | `Optional[ConsumerResolution]` | determinación de Consumer Registry |
| `identidad` | `Optional[IdentityAffirmation]` | afirmación de identidad |
| `contexto` | `Optional[ContextResolution]` | construcción de contexto |
| `decision` | `Optional[AuthorizationDecision]` | decisión de autorización |
| `capacidad` | `Optional[CapabilityResolution]` | resolución de capacidad |
| `detencion` | `Optional[ExecutionStage]` | etapa donde se detuvo (o None si completó) |
| `constancias` | `Tuple[AuditResolution, ...]` | constancias auditadas |
| `comunicacion` | `Optional[NotificationResolution]` | comunicación de cierre |

Propiedades: `completada` (bool), `resuelta` (bool).

### Entradas esperadas por System Runtime
`ExecutionRequest`:
- `solicitud: Optional[Solicitud]` (Gateway)
- `referencia_consumidor: Optional[str]`
- `referencia_identidad: Optional[str]`
- `accion: Optional[str]`
- `capacidad: Optional[str]`
- `destinatario: Optional[str]`

### Dependencias del System Runtime
Solo biblioteca estándar + contratos internos (`system_runtime.*.contract`).
Sin dependencias de `backend/`, Legal, Medical, Business, One.

## 4. Auditoría Universal Adapter (entrada)

### Modelos existentes

| Modelo | Archivo | Campos |
|---|---|---|
| `AdapterRequest` | `models/AdapterModels.ts` | `requestId, consumerId, consumerType, contextId, capability, payload, timestamp, headers?` |
| `AdapterResponse` | `models/AdapterModels.ts` | `success, requestId, consumerId, capability, data?, error?, authorization, timestamp` |
| `ConsumerAdapter` | `models/ConsumerAdapter.ts` | interface (`initialize, getMetadata, getCapabilities, getStatus`) |
| `ConsumerMetadata` | `models/ConsumerAdapter.ts` | `consumerId, type, version, status, description?, [key: string]` |
| `Capability` | `models/ConsumerAdapter.ts` | `string` (alias) |
| `CapabilitySet` | `models/ConsumerAdapter.ts` | `{ [key: string]: boolean }` |
| `ConsumerStatus` | `models/ConsumerAdapter.ts` | `'registered' \| 'validated' \| 'available' \| 'connected' \| 'rejected' \| 'disconnected'` |

### UniversalAdapter (foundation)
- `validateConsumer(consumerId, consumerType)` → `Promise<boolean>`
- `validateContext(contextId)` → `Promise<boolean>`
- `checkAuthorization(consumerId)` → `{ decision, reason }` (fail-closed: denied)
- `executeCapability(request)` → `AdapterResponse`
- `normalizeResponse(response)` → `AdapterResponse`

### Dependencias del Adapter
- `punto-cero-contracts` (workspace:^)
- `punto-cero-consumer-registry` (workspace:^)
- `ContextEngine` (eliminado en BLOQUE 8A)
- Sin imports de verticales.

## 5. Matriz de compatibilidad

| System Runtime entrega | Adapter espera | Estado |
|---|---|---|
| `IdentityAffirmation` (identidad activa) | `AdapterRequest.consumerId` (string) | 🟡 Parcial — el Adapter no recibe IdentityContext tipado; solo un string opaco |
| `ContextResolution` (contexto construido) | `AdapterRequest.contextId` (string) | 🟡 Parcial — el Adapter no recibe contexto tipado; solo un string opaco |
| `AuthorizationDecision` (UNKNOWN/ALLOW/DENY) | `AdapterResponse.authorization` (`{ decision, reason }`) | 🟡 Parcial — el Adapter define su propio tipo de decisión, no el de System Runtime |
| `CapabilityResolution` (capacidad resuelta) | `AdapterRequest.capability` (string) | 🟡 Parcial — el Adapter no recibe resolución tipada; solo un string |
| `ExecutionResult` (resultado completo) | `AdapterResponse` (`success, data, error, ...`) | 🟡 Parcial — el Adapter define su propio response, no el de System Runtime |
| `AuditResolution` (constancias) | No existe en Adapter | 🔴 Ausente — el Adapter no expone constancias auditadas |
| `NotificationResolution` (comunicación) | No existe en Adapter | 🔴 Ausente — el Adapter no expone comunicación de cierre |
| `ConsumerResolution` (constancia de consumo) | No existe en Adapter | 🔴 Ausente — el Adapter no expone la constancia del consumidor resuelto |
| `AdmissionResult` (admision) | No existe en Adapter | 🔴 Ausente — el Adapter no expone el resultado de admisión de Gateway |

### Resumen de compatibilidad
- **Tipos compartidos:** ninguno directamente. El Adapter define sus propios tipos (`AdapterRequest`, `AdapterResponse`) que no corresponden 1:1 con los de System Runtime (`ExecutionRequest`, `ExecutionResult`).
- **Frontera actual:** inexistente en código. No hay puente TS↔Python. Ambos están certificados de forma independiente.
- **Dependencia unidireccional (diseño):** Adapter → System Runtime (contratos). ✅ Declarada en arquitectura, no implementada.

## 6. Brechas encontradas

| # | Brecha | Clasificación | Impacto |
|---|---|---|---|
| 1 | No existe puente entre System Runtime (Python) y Universal Adapter (TS). | 🔴 Incorrecto (ausente) | Los consumidores no pueden invocar el Core. |
| 2 | `AdapterRequest`/`AdapterResponse` no corresponden a `ExecutionRequest`/`ExecutionResult`. | 🟡 Pendiente | Necesita contrato de traducción. |
| 3 | `ConsumerResolution`, `AdmissionResult`, `AuditResolution`, `NotificationResolution` no existen en el Adapter. | 🔴 Ausente | El Adapter no expone determinaciones del Core. |
| 4 | `ConnectionState` no existe en el Adapter (solo `ConsumerStatus`). | 🟡 Pendiente | Lifecycle incompleto. |
| 5 | `UniversalAdapter` importa `ContextEngine` (eliminado en BLOQUE 8A). | 🟢 Resuelto | Ya eliminado. |
| 6 | `UniversalAdapter` referencia `ConsumerRegistry` (interface) como clase. | 🟢 Resuelto | Cambiado a `DefaultConsumerRegistry`. |
| 7 | `checkAuthorization` siempre retorna `denied` (fail-closed, sin authorization foundation). | 🟡 Pendiente | Necesita conexión con System Runtime Authorization. |
| 8 | `executeCapability` no invoca System Runtime; solo valida y retorna `{ routed: true }`. | 🔴 Ausente | No hay ejecución real del Core. |
| 9 | No hay tipado estricto a los contextos de System Runtime. | 🟡 Pendiente | Necesita contratos compartidos (TS↔Python). |

## 7. Recomendación

### BLOQUE 9A — Definir el contrato de integración (System Runtime ↔ Adapter)

Antes de implementar cualquier conexión, definir un contrato compartido (en
`punto-cero-contracts` o un nuevo paquete `system-runtime-contracts`) que
exponga los tipos del System Runtime en TS:

- `ExecutionRequest` / `ExecutionResult`
- `AdmissionResult` / `ConsumerResolution`
- `IdentityAffirmation` / `ContextResolution`
- `AuthorizationDecision` / `CapabilityResolution`
- `AuditResolution` / `NotificationResolution`

Esto permite que el Adapter (TS) consuma el System Runtime (Python) vía un
puente (HTTP/gRPC/IPC) sin acoplarse a implementaciones.

### BLOQUE 9B — Implementar el puente

Implementar un adaptador de transporte (HTTP o IPC) que:
1. Reciba `AdapterRequest` del consumidor.
2. Lo traduzca a `ExecutionRequest` del System Runtime.
3. Ejecute `CoreRuntime.ejecutar()`.
4. Traduzca `ExecutionResult` a `AdapterResponse`.

### BLOQUE 9C — Conectar consumidores

Solo después de 9A y 9B, conectar Legal/Medical/Business/One vía el Universal
Adapter, sin modificar Core L1 ni System Runtime.

### Orden recomendado
```
9A (contrato compartido) → 9B (puente) → 9C (consumidores)
```

## 8. Archivos creados

| Archivo | Acción | Motivo |
|---|---|---|
| `SYSTEM-RUNTIME-ADAPTER-INTEGRATION-AUDIT.md` | Creado | Auditoría de integración System Runtime ↔ Universal Adapter |

## 9. Archivos modificados

Ninguno (modo READ ONLY).

## 10. Validaciones ejecutadas

```
git status   -> sin cambios de código (solo documento nuevo, untracked)
git diff     -> sin diff de código
py_compile   -> N/A (no hay código Python nuevo)
imports      -> N/A
tests        -> N/A (no se ejecutaron tests en este bloque)
```

## 11. Estado arquitectónico

| Componente | Estado |
|---|---|
| System Runtime (Python) | ✅ Certificado (operativo) |
| Universal Consumer Adapter (TS foundation) | 🟢 Certificado (pendiente conexión) |
| Contrato System → Adapter | 🟡 Parcial (tipos no compartidos) |
| Puente TS↔Python | ❌ Ausente (BLOQUE 9B) |
| Conexión con consumidores | ❌ Prohibida |

**Pendiente.** No existe puente entre System Runtime (Python) y el Universal
Adapter (TS). La integración requiere un contrato compartido (BLOQUE 9A) y un
puente de transporte (BLOQUE 9B) antes de conectar consumidores.

## 12. No continuar automáticamente

Esperando aprobación antes de cualquier implementación de contrato o puente.
