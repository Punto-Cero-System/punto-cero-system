# Certificación de producción de Runtime L2

## 1. Estado actual

La consolidación inicial de `apps/system-runtime` dejó una aplicación TypeScript compilable con health checks, lifecycle y endpoint de ejecución.

Se realizaron correcciones mínimas necesarias para hacer reproducible el entrypoint:

- `apps/system-runtime/package.json` apunta a `dist/main.js`;
- `apps/system-runtime/src/main.ts` usa tipos genéricos válidos;
- el readiness ya no declara éxito mientras el Runtime no tiene composición L2;
- el host acepta `RUNTIME_PORT`, `RUNTIME_HOST` y `PORT`;
- se eliminó el `dist/index.js` obsoleto generado por el prototipo anterior.

No se modificó Core L1.

No se modificaron los contratos congelados v0.1.0.

No se creó una implementación paralela de Runtime, Universal Adapter, Gateway o Core.

## 2. Componentes certificados

| Componente | Evidencia | Certificación |
|---|---|---|
| `apps/system-runtime` | package, tsconfig, source y build | Certificado como entrypoint compilable; no certificado como Runtime completo |
| Runtime Application | composition factories y tests | Certificado internamente |
| Runtime Bridge | RuntimeBridge y RuntimeServiceAdapter | Certificado para operaciones locales |
| Universal Adapter | RuntimeUniversalAdapter y test E2E | Certificado internamente |
| Core Execution Adapter | CoreExecutionAdapter | Certificado internamente |
| Core Client | transporte interno y HTTP loopback | Certificado para pruebas; no para producción |
| Core L1 | host Core externo | Sin modificación; validado solo por tests temporales |
| Docker | Dockerfile preparado | Container-ready preparado; imagen no construida |

## 3. Componentes pendientes

### Composición de producción

El entrypoint no construye todavía:

- Runtime Application;
- Runtime Bridge;
- Universal Adapter;
- Core Client;
- Runtime Context Admission;
- bindings de Consumer Registry, Workspace, Capability, License y Authorization;
- Core Execution Adapter.

Las clases correspondientes existen y están probadas, pero `apps/system-runtime/src/main.ts` no las instancia ni las conecta.

### POST /runtime/execute

El endpoint existe, pero devuelve `503 not_configured`.

Por tanto, no puede considerarse certificado el flujo completo de ejecución.

### Core externo

El transporte HTTP de Core Client:

- funciona en loopback de prueba;
- exige `environment=test`;
- exige opt-in explícito de loopback;
- no acepta HTTPS o identidad de service productiva;
- no tiene OIDC/JWKS;
- no tiene mTLS;
- no tiene configuración productiva externa completa.

### Identity y Admission

No existe una implementación de producción de:

- autenticación de consumidor;
- principal de servicio;
- vínculo identidad-consumidor;
- validación OIDC;
- confianza mTLS;
- Admission gobernada.

## 4. Flujo validado

### Flujo HTTP del host

Validado:

```text
Node process
  -> http.createServer
  -> GET /health/live
  -> GET /health/ready
  -> POST /runtime/execute
  -> 503 until production composition
  -> SIGTERM/SIGINT -> stop()
```

Validado por test:

- inicio;
- liveness `200`;
- readiness `503` en estado degraded;
- ejecución `503 not_configured`;
- ruta inexistente `404`;
- shutdown.

### Flujo interno probado

Validado por las pruebas existentes:

```text
RuntimeUniversalAdapter
  -> ConsumerRuntimeEntryAdapter
  -> RuntimeApplication
  -> RuntimeOrchestrator
  -> RuntimeBridge / RuntimeServices
  -> CoreExecutionAdapter
  -> CoreClientImpl
  -> CoreHttpExecutionClient
  -> POST /api/v1/ejecutar
  -> Core L1 temporal
```

La prueba Universal Adapter confirma que:

- el adaptador delega al Entry;
- el Entry admite y despacha;
- el Core Client recibe el request oficial;
- la respuesta Core se preserva.

La prueba Core Client confirma:

- clasificación de errores;
- validación wire;
- liveness;
- timeout;
- HTTP status;
- respuesta Core real temporal.

## 5. Composición del sistema

`createRuntimeApplication()` existe y compone internamente:

- `RuntimeServiceAdapter`;
- `RuntimeBridge`;
- `RuntimeOrchestrator`;
- bindings de autoridad;
- Core Execution Adapter opcional.

`createRuntimeConsumerEntry()` existe y compone:

- contexto request-scoped;
- `RuntimeApplication`;
- `RuntimeExecutionDispatcher`;
- `ConsumerRuntimeEntryAdapter`;
- Admission.

`RuntimeUniversalAdapter` existe como clase de entrada y delega al Consumer Runtime Entry.

No existe una dependencia circular detectada en los imports directos auditados.

El único bloqueo de composición es que el host no instancia estas factories con bindings de producción.

Core L1 permanece aislado; no se encontraron importaciones ni cambios que modifiquen el repositorio o contrato Core.

## 6. HTTP y producción

### Health

Implementado y probado:

- `GET /health/live`;
- `GET /health/ready`.

El estado actual es honesto:

- live: `200` cuando el listener responde;
- ready: `503` mientras la composición productiva no esté inicializada;
- ready nunca se declara `healthy` artificialmente.

### Lifecycle

Implementado:

- startup;
- shutdown exportado;
- cierre del servidor;
- handlers de `SIGTERM` y `SIGINT`;
- estados live/ready;
- error de listener.

Pendiente para producción:

- shutdown de Runtime Application;
- shutdown de Universal Adapter;
- cierre del Core Client;
- tiempo límite de graceful shutdown;
- startup failure con cleanup completo.

### Configuración

Preparada:

- `RUNTIME_HOST`;
- `RUNTIME_PORT`;
- compatibilidad con `PORT`;
- argumento CLI de puerto todavía soportado.

Pendiente:

- `CORE_HTTP_ENDPOINT`;
- `CORE_HTTP_VERSION`;
- timeout de conexión;
- timeout de respuesta;
- identidad del Runtime;
- trust bundle;
- issuer/audience;
- JWKS;
- secretos externos.

## 7. Seguridad

### Identidad

Bloqueado:

- resolver principal autenticado;
- validar vínculo con `consumerId`;
- validar vínculo con `identityId`;
- validar claims OIDC.

### mTLS

No implementado.

Faltan:

- trust bundle;
- certificado cliente;
- llave;
- CA;
- validación SAN/hostname.

### OIDC/JWKS

No implementado.

Faltan:

- issuer;
- audience;
- JWKS;
- cache/rotación;
- validación de firma, expiración y claims.

La solicitud HTTP no debe aceptar referencias opacas como prueba de identidad.

## 8. Docker

Se creó:

- `apps/system-runtime/Dockerfile`.

La imagen prevista:

- usa `node:22-alpine`;
- ejecuta como usuario `node`;
- expone `3456`;
- usa variables externas;
- no incluye secretos;
- compila el runtime y sus dependencies workspace.

No se ejecutó Docker build.

Docker no debe reemplazar una composición no existente ni hacer que `/runtime/execute` se considere operativo.

## 9. Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| Build `pnpm --filter punto-cero-system-runtime build` | PASS |
| Test Runtime Application | 7 PASS |
| Test Universal Adapter | 2 PASS |
| Test Core Client | 21 PASS |
| Test System Runtime | 1 PASS |
| Docker build | NO EJECUTADO; descarga/reproducción no autorizada |

## 10. Bloqueadores reales

1. `/runtime/execute` no está conectado a Runtime Application.
2. Falta instanciar Universal Adapter con una composición productiva.
3. Falta instancia real de Admission gobernada.
4. Falta binding de producción de Consumer/Workspace/Capability/License/Authorization.
5. Falta transporte Core externo seguro.
6. Falta autenticación Runtime-consumidor-Core.
7. Falta vínculo gobernado identidad-consumidor.
8. Falta shutdown completo de todas las dependencias.
9. Falta observabilidad estructurada.
10. Falta prueba desde el endpoint HTTP hasta Core L1 real.

## 11. Gates restantes para staging

### Gate A: composición

- instanciar Runtime Application;
- instanciar Runtime Entry;
- instanciar Universal Adapter;
- instanciar Core Execution Adapter;
- instanciar Core Client.

### Gate B: confianza

- definir OIDC o mTLS;
- definir principal de Runtime;
- definir principal de consumidor;
- validar vínculo de identidad;
- aprobar mapping de `consumerId`, `identityId`, acción y capacidad.

### Gate C: Core

- endpoint Core staging;
- configuración externa;
- readiness Core;
- transporte autenticado;
- timeout/retry/ambigüedad.

### Gate D: operación

- logs estructurados;
- trace/request ID;
- metrics;
- shutdown completo;
- limits y timeouts.

### Gate E: certificación

- Consumer -> Runtime -> Universal Adapter -> Core;
- rechazo sin Core;
- rechazo sin trust;
- shutdown;
- readiness.

## 12. Recomendación de siguiente fase

La siguiente fase debe cerrar primero la composición de producción y el trust boundary.

No se recomienda pasar a staging hasta que:

- `/runtime/execute` esté conectado al Runtime Application existente;
- Core Client use una configuración externa segura;
- Admission esté gobernada;
- Core L1 sea alcanzable en staging;
- cada recurso tenga shutdown;
- el readiness refleje la composición y Core real.

No se recomienda modificar contratos antes de aprobar el contrato externo del host.
