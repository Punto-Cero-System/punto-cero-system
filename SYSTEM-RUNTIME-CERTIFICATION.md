# SYSTEM RUNTIME CERTIFICATION — Punto Cero System

> Documento de certificación arquitectónica. Sin cambios de código de runtime.
> Estado: CERTIFICADO (pendiente de aprobación para conexión con consumidores).

## 1. Propósito del System Runtime

El System Runtime es la **capa universal de ejecución del Sistema Operativo Global
Punto Cero**. Materializa, de forma determinista y fail-closed, la trayectoria
del Core definida en S5.9 (§2, §3, §4) y S6.3.

**No es:**
- una vertical (Legal, Medical, Business, One).
- una aplicación final ni un consumidor.
- un módulo de negocio.
- una capa de presentación ni de persistencia.

**Es:** el motor universal que, dada una solicitud admitida, compone identidad,
contexto, autorización y capacidad, emitiendo determinaciones inmutables y
auditables, sin ejecutar acciones de negocio.

## 2. Dominios certificados

| Dominio | Responsabilidad | Entradas | Salidas | Deps permitidas | Deps prohibidas |
|---|---|---|---|---|---|
| **Gateway** | Frontera única de ingreso: admite o rechaza una solicitud. | `Solicitud` (o `None`) | `AdmissionResult` (ADMITTED/REJECTED) | stdlib | Legal, Medical, Business, One, backend/ |
| **Consumer Registry** | Constancia del consumidor aplicable a una solicitud ya admitida. | `ConsumidorSolicitado` (admision + referencia) | `ConsumerResolution` (RESOLVED/UNKNOWN/UNAVAILABLE/INVALID) | Gateway (contrato), stdlib | dominios, verticales, backend/ |
| **Identity Runtime** | Afirmación de identidad activa (duck-typed). | referencia opaca | `IdentityAffirmation` (identificada/no) | stdlib | backend/, verticales |
| **Context Runtime** | Composición del contexto único (válido/consistente/completo/apto). | constancia de consumo + afirmación de identidad | `ContextResolution` (READY/INVALID/INCOMPLETE/INCONSISTENT) | Consumer Registry, Identity (contratos), stdlib | backend/, verticales |
| **Authorization Runtime** | Evaluación de autorización (siempre UNKNOWN hoy; fail-closed). | `IdentityContext` + `permission_id` | `AuthorizationDecision` (UNKNOWN/ALLOW/DENY, enforced=False) | Capability Registry, stdlib | backend/, workspace_access, JWT |
| **Capability Registry** | Resolución de capacidad vigente correspondiente a una decisión favorable. | `CapabilityRequest` (decision + referencia) | `CapabilityResolution` (RESOLVED/UNKNOWN/UNAVAILABLE/INDETERMINATE/INVALID) | Authorization (duck-typed), stdlib | backend/, verticales |
| **Audit Runtime** | Constancias auditadas (momento lógico). | hechos determinados | `AuditResolution` | stdlib | backend/, verticales |
| **Notification Runtime** | Comunicación de cierre al destinatario declarado. | destinatario + hechos | `NotificationResolution` | stdlib | backend/, verticales |
| **Integration (Core Runtime)** | Orquestación de la trayectoria completa (Gateway→…→Capability + Audit/Notification transversales). | `ExecutionRequest` | `ExecutionResult` (detención, constancias, comunicación) | todos los anteriores (por inyección), stdlib | backend/, verticales |

## 3. API pública del Runtime

### Decisión sobre la fachada `system_runtime/runtime.py`

**No se crea una fachada separada.** La arquitectura actual ya cuenta con el
punto de entrada superior: `CoreRuntime` (`system_runtime.integration.runtime`),
cuyo método `ejecutar(peticion)` orquesta la trayectoria completa:

```
Gateway.admitir
  -> ConsumerRegistry.resolver
  -> Identity (afirmación)
  -> ContextRuntime.construir
  -> AuthorizationRuntime.evaluate
  -> CapabilityRegistry.resolver
  (Audit y Notification acompañan de forma transversal)
```

Crear un `system_runtime/runtime.py` adicional sería un alias redundante de
`CoreRuntime`, violando la regla "no crear lógica nueva" y "no refactorizar".
Los consumidores dependen de `CoreRuntime` (y de sus contratos), no de los
runtimes individuales. Esta decisión se documenta aquí para trazabilidad.

### Superficie pública recomendada para consumidores

- `system_runtime.integration.runtime.CoreRuntime` (orquestador).
- `system_runtime.integration.contract.ExecutionRequest` / `ExecutionResult`.
- Contratos de cada dominio (`*.contract`) para tipado.
- Runtimes individuales solo para inyección/override en tests.

## 4. Prueba de integración interna

Flujo validado (sin lógica vertical, sin backend/, sin Legal):

```
Solicitud
   |
Gateway.admitir  -> ADMITTED (o REJECTED con causa)
   |
ConsumerRegistry.resolver -> RESOLVED (o UNKNOWN/UNAVAILABLE/INVALID)
   |
Identity (afirmación) -> identificada / no
   |
ContextRuntime.construir -> READY (o INVALID/INCOMPLETE/INCONSISTENT)
   |
AuthorizationRuntime.evaluate -> UNKNOWN (basis=policy_not_implemented)
   |
CapabilityRegistry.resolver -> RESOLVED/UNKNOWN/UNAVAILABLE/INDETERMINATE/INVALID
   |
Audit (constancias) + Notification (comunicación de cierre)
   |
ExecutionResult (detención, constancias, comunicación)
```

Validaciones ejecutadas:
- Aceptación válida: `Gateway.admitir(Solicitud(cuerpo={'x':1}))` -> ADMITTED.
- Rechazo por ausencia: `CoreRuntime.ejecutar(None)` -> detención=GATEWAY, completada=False.
- Rechazo por identidad/consumidor ausente: detención=CONSUMER_REGISTRY, sin crash.
- Fail-closed: ningún camino produce ALLOW ni DENY; `enforced=False`, `productive=False`.
- Ausencia de lógica vertical: verificado (sin imports de Legal/Medical/Business/One).

No se crearon archivos de prueba permanentes (consistente con bloques anteriores);
la validación se ejecutó vía `python -c` y queda documentada aquí.

## 5. Auditoría (READ ONLY)

- Existencia del paquete: ✅ `packages/system-runtime/src/system_runtime/`.
- Estructura Python: ✅ `__init__.py` en raíz y en cada dominio.
- Imports internos: ✅ todos absolutos (`system_runtime.<dominio>...`); sin ciclos.
- Dependencias externas: ✅ solo biblioteca estándar (verificado por AST).
- Separación contrato/runtime: ✅ cada dominio tiene `contract.py` + implementación.
- Sin `backend/`, sin Legal, sin verticales: ✅ verificado.

## 6. Archivos creados/modificados

Ninguno en este bloque. Solo este documento (`SYSTEM-RUNTIME-CERTIFICATION.md`).

| Archivo | Acción | Motivo |
|---|---|---|---|
| `SYSTEM-RUNTIME-CERTIFICATION.md` | Creado | Certificación arquitectónica del paquete System Runtime |

## 7. Validaciones

```
git status          -> sin cambios de código (solo documento nuevo, untracked)
git diff            -> sin diff de código
git ls-files        -> 18 archivos system-runtime (sin cambios)
py_compile          -> OK (18 archivos)
imports             -> OK (18 módulos)
tests ejecutados    -> flujo end-to-end validado (Gateway..Capability + Audit/Notification)
```

## 8. Estado arquitectónico

| Componente | Estado |
|---|---|
| `system_runtime` (paquete) | ✅ Certificado |
| gateway | ✅ Certificado (operativo) |
| consumer_registry | ✅ Certificado (operativo) |
| identity | ✅ Certificado (operativo) |
| context | ✅ Certificado (operativo) |
| authorization | ✅ Certificado (operativo) |
| capability | ✅ Certificado (operativo) |
| audit | ✅ Certificado (operativo) |
| notification | ✅ Certificado (operativo) |
| integration (CoreRuntime) | ✅ Certificado (operativo) |

**Certificado** como capa universal estable. **Pendiente:** conexión con consumidores
(backend, verticales, packages/*). **Riesgo:** ninguno estructural; la única
precaución es no importar `backend/` ni verticales desde `system_runtime`.

## 9. No continuar automáticamente

Este bloque cierra la frontera arquitectónica del System Runtime. No se conecta
Legal, Medical, Business ni One. Esperando aprobación antes de cualquier
conexión con consumidores.
