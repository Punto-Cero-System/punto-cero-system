# RUNTIME TRANSPORT BRIDGE DESIGN — Punto Cero System

> Diseño del puente de transporte entre System Runtime (Python) y Universal
> Consumer Adapter (TypeScript). Sin implementación. Sin código.
> Estado: PROPUESTA (pendiente de aprobación).

## 1. Objetivo

Definir el puente de transporte que conecta el System Runtime (Python) con el
Universal Consumer Adapter (TypeScript) a través del contrato compartido
(`packages/runtime-contracts/`), sin modificar ninguno de los componentes
certificados ni implementar lógica de negocio.

## 2. Arquitectura actual

```
┌──────────────────────────────┐
│  System Runtime (Python)      │  <- certificado
│  packages/system-runtime/    │
└──────────────┬───────────────┘
               │ ExecutionResult
               ▼
┌──────────────────────────────┐
│  Shared Runtime Contract     │  <- certificado (v1.0.0)
│  packages/runtime-contracts/ │
└──────────────┬───────────────┘
               │ (sin puente hoy)
               ▼
┌──────────────────────────────┐
│  Universal Consumer Adapter  │  <- certificado (foundation)
│  packages/universal-adapter/ │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│  Consumers (Legal/Medical/   │
│  Business/One)               │
└──────────────────────────────┘
```

No existe hoy un puente de transporte. Ambos lados están certificados de forma
independiente y comparten el contrato (v1.0.0).

## 3. Opciones evaluadas

### Opción A — HTTP REST

- **Ventajas:** estándar, ampliamente soportado, fácil de depurar (curl, Postman),
  compatible con cualquier lenguaje, soporta versionado por URL/header.
- **Riesgos:** latencia de red, necesidad de servidor HTTP en Python, CORS,
  serialización JSON, gestión de conexiones.
- **Versionado:** por path (`/v1/...`) o header (`Accept: application/vnd...`).
- **Seguridad:** TLS, autenticación por token (JWT/API key), rate limiting.
- **Latencia:** ~1-10ms local, mayor en red.
- **Veredicto:** ✅ Viable y estándar.

### Opción B — Eventos / Message Bus

- **Ventajas:** desacoplamiento total, asincronía nativa, escalabilidad horizontal,
  trazabilidad por eventos.
- **Riesgos:** complejidad operativa (broker: RabbitMQ/Kafka/Redis), latencia
  mayor, debugging más difícil, dependencia de infraestructura externa.
- **Versionado:** por topic/queue name o schema registry.
- **Seguridad:** TLS + auth del broker.
- **Latencia:** ~5-50ms.
- **Veredicto:** ⚠️ Sobredimensionado para la fase actual (single-node).

### Opción C — IPC interno

- **Ventajas:** latencia mínima (~0.1ms), sin red, sin serialización HTTP,
  proceso único.
- **Riesgos:** acoplamiento a un solo proceso/máquina, difícil de escalar,
  dependencia de plataforma (pipes/sockets), debugging limitado.
- **Versionado:** por protocolo interno.
- **Seguridad:** aislamiento de proceso (menos superficie de ataque).
- **Latencia:** ~0.1-1ms.
- **Veredicto:** ⚠️ Óptimo para desarrollo local, no para producción distribuida.

### Opción D — Otra arquitectura recomendada

**Hybrid: HTTP REST (local) + IPC (in-process) con interfaz unificada.**

- Interfaz común: `RuntimeBridge.execute(request: RuntimeRequest) -> RuntimeResponse`.
- Implementación local (dev/test): IPC (pipes/sockets) para mínima latencia.
- Implementación producción: HTTP REST con TLS.
- El consumidor no sabe qué transporte se usa; solo depende de la interfaz.

- **Ventajas:** flexibilidad, testabilidad, migración gradual.
- **Riesgos:** dos implementaciones que mantener.
- **Veredicto:** ✅ Recomendada (máxima flexibilidad).

## 4. Comparación

| Criterio | HTTP REST | Message Bus | IPC | Hybrid (recomendado) |
|---|---|---|---|---|
| Latencia | Media | Alta | Baja | Baja-Media |
| Complejidad operativa | Baja | Alta | Media | Media |
| Escalabilidad | Alta | Muy alta | Baja | Alta |
| Debugging | Fácil | Difícil | Medio | Fácil-Medio |
| Seguridad | TLS + auth | TLS + auth broker | Aislamiento proceso | Ambas |
| Versionado | Por URL/header | Por topic | Por protocolo | Por interfaz + URL |
| Independencia de lenguaje | ✅ | ✅ | ⚠️ | ✅ |
| Adecuado para fase actual | ✅ | ❌ | ✅ | ✅ |

## 5. Recomendación

**Opción D (Hybrid) con prioridad HTTP REST para producción e IPC para dev/test.**

Justificación:
1. El contrato compartido (`runtime-contracts`) ya define la interfaz neutral.
2. HTTP REST es el estándar de facto para puentes cross-language (Python ↔ TS).
3. IPC permite desarrollo y tests sin infraestructura externa.
4. La interfaz `RuntimeBridge` oculta el transporte al consumidor.
5. Permite migración gradual: empezar con IPC (local), migrar a HTTP (producción).

## 6. Contrato de transporte

### Interfaz del puente

```
interface RuntimeBridge {
  execute(request: RuntimeRequest): Promise<RuntimeResponse>;
  health(): Promise<HealthStatus>;
  version(): string;  // contract version
}
```

### Request (HTTP)

```
POST /runtime/v1/execute
Content-Type: application/json
Authorization: Bearer <token>

Body: RuntimeRequest (JSON)
```

### Response (HTTP)

```
200 OK
Content-Type: application/json

Body: RuntimeResponse (JSON)

--- o ---

4xx/5xx
Content-Type: application/json

Body: { "error": "...", "code": "..." }
```

### Códigos de estado

| HTTP Status | Significado |
|---|---|
| 200 | Ejecución completada (puede ser rechazo fail-closed, no error HTTP) |
| 400 | Solicitud malformada (no cumple el contrato) |
| 401 | No autenticado |
| 403 | No autorizado |
| 404 | Capability no encontrada |
| 429 | Rate limit excedido |
| 500 | Error interno del runtime |
| 503 | Runtime no disponible |

Nota: un resultado `REJECTED` del Core (fail-closed) se devuelve como 200 con
`success=false` y `error` poblado. Solo errores de transporte/infraestructura
son 4xx/5xx.

### Versionado

- Por path: `/runtime/v1/...`, `/runtime/v2/...`.
- Por header: `X-Contract-Version: 1.0.0`.
- El puente valida que `contract_version` del request coincida con la versión
  soportada. Mismatch → 400.

## 7. Seguridad

### Principios
1. **TLS obligatorio** en producción (HTTP REST).
2. **Autenticación:** Bearer token (JWT o API key) en cada request.
3. **Autorización:** el puente valida que el consumidor tenga permiso para
   invocar el Core (delegado a System Runtime / Capability Registry).
4. **Rate limiting:** por consumidor, por endpoint.
5. **Input validation:** el puente valida el request contra el JSON Schema del
   contrato antes de pasarlo al runtime. Fail-closed: request inválido → 400.
6. **No exposición de internals:** el puente no expone stack traces ni detalles
   internos del runtime.
7. **Aislamiento:** el puente es la única puerta de entrada; no hay acceso
directo al runtime desde consumidores.

### Flujo de seguridad

```
Consumer -> [TLS] -> Bridge -> [validación schema] -> [auth] -> Runtime
Runtime -> [sanitización] -> Bridge -> [TLS] -> Consumer
```

## 8. Observabilidad

### Logs
- Cada ejecución genera un `execution_reference` (trazabilidad end-to-end).
- El puente loguea: request_id, consumer_id, outcome (admitted/rejected),
  detención, latencia, status code.
- Sin datos sensibles (no passwords, tokens, PII).

### Métricas
- `runtime_requests_total` (counter, por consumer, por outcome).
- `runtime_request_duration_seconds` (histogram).
- `runtime_errors_total` (counter, por código de error).
- `runtime_active_connections` (gauge).

### Trazabilidad
- `execution_reference` propagado en headers (`X-Execution-Reference`).
- Correlación con `request_id` del consumidor.
- Audit trail del System Runtime conservado en `ExecutionResult.constancias`.

## 9. Manejo de errores

### Clasificación

| Tipo | Ejemplo | HTTP Status | Acción |
|---|---|---|---|
| Validación de contrato | Campo faltante, tipo incorrecto | 400 | Rechazar, no ejecutar |
| Autenticación | Token inválido/expirado | 401 | Rechazar |
| Autorización | Consumidor sin permiso | 403 | Rechazar |
| No encontrado | Capability inexistente | 404 | Rechazar |
| Rate limit | Exceso de requests | 429 | Rechazar (con Retry-After) |
| Ejecución (fail-closed) | Identidad inválida, contexto incompleto | 200 | Devolver `success=false` + `error` |
| Error interno | Excepción no controlada | 500 | Log + devolver error genérico |
| Runtime no disponible | Runtime caído | 503 | Rechazar (con Retry-After) |

### Principio fail-closed
- Si el puente no puede validar el request → 400 (no ejecuta).
- Si el runtime lanza excepción → 500 (no devuelve resultado parcial).
- Si el puente no puede traducir la respuesta → 500.
- Nunca se devuelve una respuesta parcial o inconsistente.

### Formato de error

```json
{
  "error": "descripción genérica",
  "code": "ERROR_CODE",
  "requestId": "...",
  "timestamp": "ISO-8601"
}
```

Sin stack traces ni detalles internos.

## 10. Plan de implementación futuro (BLOQUE 9B)

1. **Fase 1 — Interfaz:** Definir `RuntimeBridge` (Python + TS) con `execute()`, `health()`, `version()`.
2. **Fase 2 — IPC (dev/test):** Implementar puente IPC (pipes/sockets) para desarrollo local y tests.
3. **Fase 3 — HTTP REST (producción):** Implementar servidor HTTP en Python (FastAPI/Starlette) + cliente TS (fetch/axios).
4. **Fase 4 — Validación:** Ejecutar flujo end-to-end (Gateway → ... → Capability) vía puente.
5. **Fase 5 — Seguridad:** TLS, auth, rate limiting.
6. **Fase 6 — Observabilidad:** Logs, métricas, trazabilidad.

### Dependencias del BLOQUE 9B
- `packages/runtime-contracts/` (contrato compartido, ya certificado).
- `packages/system-runtime/` (runtime, ya certificado).
- `packages/universal-adapter/` (adapter, certificado).

### Restricciones del BLOQUE 9B
- No modificar System Runtime.
- No modificar Universal Adapter (salvo integración de transporte).
- No conectar consumidores reales.
- No crear lógica de negocio.

## Restricciones aplicadas en este documento

- No se movieron archivos.
- No se copió código.
- No se modificaron imports.
- No se crearon commits.
- No se crearon archivos de código (solo este documento de diseño).
- No se modificó Legal, System Runtime, Runtime Contracts ni Universal Adapter.

## Estado

**PROPUESTA — pendiente de aprobación.**
No se implementará el puente hasta recibir aprobación explícita.
