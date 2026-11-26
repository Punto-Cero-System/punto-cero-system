# SYSTEM CONSUMER ADAPTER ARCHITECTURE — Punto Cero System

> Documento de decisión arquitectónica. Sin cambios de código.
> Estado: PROPUESTA (pendiente de aprobación).

## 1. Propósito

El Universal Consumer Adapter es la **capa universal de conexión entre el System
Runtime y los consumidores externos/internos** (Legal, Medical, Business, One).

**No es:**
- una aplicación.
- una vertical.
- un workspace.
- un sistema de negocio.
- un SDK ni un Gateway.

**Es:** el puente oficial y estandarizado que permite a cualquier consumidor L2
conectarse al System Runtime sin conocer su implementación interna, sin acceder
a Core L1 directamente y sin duplicar lógica de entrada.

## 2. Responsabilidades

El Adapter:

- ✅ Registra consumidores.
- ✅ Valida consumidores.
- ✅ Expone capacidades disponibles.
- ✅ Controla estado de conexión (lifecycle).
- ✅ Recibe contexto autorizado del System Runtime.

El Adapter NO:

- ❌ Ejecuta lógica de negocio.
- ❌ Conoce reglas Legal, Medical, Business ni One.
- ❌ Conoce UI de ningún consumidor.
- ❌ Modifica Core L1.
- ❌ Accede a bases de datos externas.
- ❌ Implementa autenticación ni sesiones.

## 3. Contrato System → Adapter

### Entrada desde System Runtime (hacia el Adapter)

```
IdentityContext
OrganizationContext
WorkspaceContext
LicenseContext
CapabilityResolution
AuthorizationDecision
ExecutionContext
```

### Salida hacia el consumidor

```
ConsumerContext
ConsumerCapabilities
ConsumerStatus
ConnectionState
```

### Frontera

```
System Runtime  --(contrato)-->  Universal Consumer Adapter  --(contrato)-->  Consumer L2
```

El Adapter traduce la frontera del System Runtime en una interfaz estable para
los consumidores, sin interpretar ni ejecutar lógica de negocio.

## 4. Auditoría de integración con System Runtime

### Estado actual del paquete `packages/universal-adapter/`

- Paquete TypeScript existente (foundation, sin conexión real).
- Depende de `punto-cero-contracts` y `punto-cero-consumer-registry` (workspace:^).
- Expone: `ConsumerAdapter`, `ConsumerMetadata`, `Capability`, `CapabilitySet`,
  `ConsumerStatus`, `AdapterRequest`, `AdapterResponse`, `UniversalAdapter`,
  `DefaultUniversalAdapter`.
- `UniversalAdapter` importa `ConsumerRegistry`, `ContextEngine`,
  `AuthorizationFoundation` (TS) — acoplamiento a paquetes TS existentes.

### Auditoría (READ ONLY) — hallazgos

| Hallazgo | Clasificación |
|---|---|
| Paquete TS existente, solo foundation (no-op) | 🟢 Correcto |
| Depende de `consumer-registry` y `contracts` (workspace) | 🟢 Correcto |
| No importa Core L1 directamente | 🟢 Correcto |
| No integra verticales reales | 🟢 Correcto |
| `UniversalAdapter` referencia `ConsumerRegistry`/`ContextEngine`/`AuthorizationFoundation` TS que pueden no existir aún | 🟠 Riesgo (verificar build) |
| Sin validación de build (tsc) ejecutada | 🟡 Recomendación |
| Sin Python counterpart (el System Runtime es Python) | 🟡 Recomendación |

### Dependencias permitidas

```
Universal Consumer Adapter
        |
        v
System Runtime (CoreRuntime, contratos)
        |
        v
Core L1 (Identity, Context, Authorization, Capability)
```

### Dependencias prohibidas

```
Legal / Medical / Business / One  -->  Universal Adapter   (PROHIBIDO)
Universal Adapter  -->  Core L1 directo                    (PROHIBIDO)
Universal Adapter  -->  bases de datos externas            (PROHIBIDO)
```

El adapter depende únicamente de System Runtime (vía contratos), nunca de
verticales ni de Core L1 directamente.

## 5. Decisión de implementación

### Opción A — Paquete independiente `packages/universal-adapter` (RECOMENDADA)

- Mantiene independencia (ya existe como paquete TS).
- No modifica Core L1 ni System Runtime.
- Permite evolución independiente por vertical.
- Veredicto: ✅ Recomendada.

### Opción B — Integrar en System Runtime
- Solo si existe razón arquitectónica fuerte (no la hay).
- Veredicto: ❌ No recomendada.

### Opción C — Nueva capa `packages/system-adapter`
- Redundante con `universal-adapter` existente.
- Veredicto: ❌ No recomendada.

**Decisión: Opción A.** El paquete `packages/universal-adapter` ya existe como
foundation TS; se mantiene como paquete independiente. No se crea código nuevo
en este bloque.

## 6. Archivos existentes (auditoría)

| Archivo | Tipo | Descripción |
|---|---|---|
| `packages/universal-adapter/package.json` | Config | npm package (TS) |
| `packages/universal-adapter/tsconfig.json` | Config | TypeScript config |
| `packages/universal-adapter/README.md` | Doc | Documentación foundation |
| `packages/universal-adapter/src/index.ts` | TS | Exportaciones principales |
| `packages/universal-adapter/src/adapter.ts` | TS | `UniversalAdapter` (foundation) |
| `packages/universal-adapter/src/adapter/DefaultUniversalAdapter.ts` | TS | No-op implementation |
| `packages/universal-adapter/src/models/AdapterModels.ts` | TS | `AdapterRequest`, `AdapterResponse` |
| `packages/universal-adapter/src/models/ConsumerAdapter.ts` | TS | Interfaces `ConsumerAdapter`, `ConsumerMetadata`, `Capability`, `CapabilitySet`, `ConsumerStatus` |
| `packages/universal-adapter/src/models/AdapterTests.ts` | TS | Tests foundation |

## 7. Cambios realizados en este bloque

| Archivo | Acción | Motivo |
|---|---|---|
| `SYSTEM-CONSUMER-ADAPTER-ARCHITECTURE.md` | Creado | Definir frontera universal de conexión (documentación) |

No se modificó código. No se crearon archivos de código. No se movieron archivos.

## 8. Validaciones

```
git status   -> sin cambios de código (solo documento nuevo, untracked)
git diff     -> sin diff de código
py_compile   -> N/A (no hay código Python nuevo)
imports      -> N/A
tests        -> N/A (no se ejecutaron tests en este bloque)
```

## 9. Estado arquitectónico

| Componente | Estado |
|---|---|
| Universal Consumer Adapter (TS foundation) | 🟡 Foundation (no-op, pendiente validación build) |
| Contrato System → Adapter | ✅ Documentado |
| Dependencias (contracts, consumer-registry) | ✅ Declaradas |
| Conexión real con System Runtime | ❌ Pendiente (BLOQUE posterior) |
| Conexión con verticales (Legal/Medical/Business/One) | ❌ Prohibida en este bloque |

**Certificado** como definición arquitectónica. **Pendiente:** validación de build TS, conexión real con System Runtime (Python), implementación de adapters por vertical. **Riesgo:** `UniversalAdapter` referencia paquetes TS (`consumer-registry`, `context-engine`, `authorization-foundation`) que deben existir y compilar; verificar con `tsc`.

## 10. No continuar automáticamente

Este bloque define la frontera universal de conexión de Punto Cero System. No se
conecta Legal, Medical, Business ni One. No se modifica Core L1 ni System Runtime.
Esperando aprobación antes de cualquier implementación o conexión con consumidores.
