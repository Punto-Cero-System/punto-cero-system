# Hoja de ruta de producción de System Runtime L2

## Alcance

Auditoría de diseño y preparación para convertir el Runtime L2 existente en un servicio ejecutable oficial de Punto Cero System.

Repositorios y límites auditados:

- `C:\Users\darwi\punto-cero-system`;
- `apps/system-runtime`;
- packages Runtime y Core Client relacionados.

No se modificó Core L1, no se implementó el servicio, no se añadieron endpoints, no se instalaron dependencias y no se realizó ningún commit o push.

## 1. Estado actual

### Entry point

El único ejecutable observable en `apps/system-runtime` es `dist/index.js`.

No existe:

- `package.json`;
- fuente `src`;
- `tsconfig`;
- scripts de build/start/test;
- manifiesto de despliegue;
- composición reproducible.

El bundle actual:

- carga Node `http`;
- inicia `http.createServer`;
- expone `GET /health`;
- usa `process.env.PORT`;
- mantiene el proceso vivo con `server.listen`;
- ejecuta una implementación local de `RuntimeBootstrapImpl`;
- usa una plataforma ficticia con storage, builder y factory vacíos.

Por tanto, `apps/system-runtime` no es todavía el Runtime L2 oficial ejecutable. Es un prototipo mínimo de proceso y health server.

### Lifecycle

El prototipo:

- tiene un estado interno `STOPPED -> INITIALIZING -> RUNNING`;
- no registra `SIGTERM` o `SIGINT`;
- no cierra el servidor HTTP;
- no llama shutdown de Runtime Application;
- no llama shutdown de Universal Adapter;
- no llama `CoreClient.close()`;
- no implementa readiness basado en dependencias.

Estado: lifecycle mínimo del bundle, no lifecycle operativo de Runtime.

### Composición

Los packages sí contienen piezas ejecutables internas:

- `runtime-application`;
- `runtime-bridge`;
- `runtime-services`;
- `runtime-contracts`;
- `universal-adapter`;
- `core-client`;
- `runtime-infrastructure`.

La fábrica `createRuntimeConsumerEntry()` compone:

1. `AsyncLocalRuntimeRequestContextCarrier`;
2. `RuntimeApplication`;
3. `RuntimeExecutionDispatcher`;
4. `ConsumerRuntimeEntryAdapter`.

`createRuntimeApplication()` compone:

1. `RuntimeServiceAdapter`;
2. `RuntimeBridge`;
3. `RuntimeOrchestrator`;
4. bindings de autoridades;
5. `CoreExecutionAdapter`.

Esta composición está probada internamente.

No está conectada al bundle `apps/system-runtime`.

### Runtime Platform

`packages/runtime-platform` no posee actualmente:

- package manifest;
- fuente en `src`;
- exportación utilizada por la app.

Solo existen artefactos `dist` generados.

Por tanto, `RuntimeBootstrapImpl` utilizado por el bundle no está integrado con una plataforma Runtime real. Es código de prototipo embebido dentro del bundle.

## 2. Componentes existentes

| Componente | Evidencia | Estado |
|---|---|---|
| Runtime Application | `packages/runtime-application/src/application/RuntimeApplication.ts` | Implementado internamente |
| Consumer Entry | `packages/runtime-application/src/application/ConsumerRuntimeEntryAdapter.ts` | Implementado; sin host público |
| Runtime Orchestrator | `packages/runtime-application/src/orchestration/RuntimeOrchestrator.ts` | Implementado; operaciones locales y Core |
| Runtime Bridge | `packages/runtime-bridge/src/bridge/RuntimeBridge.ts` | Implementado para servicios locales |
| Runtime Services | `packages/runtime-services/src/` | Implementado parcialmente; bindings inyectados |
| Runtime Contracts | `packages/runtime-contracts/src/` | Tipos implementados |
| Runtime Platform | solo `dist` generado | Prototipo, no package reproducible |
| Universal Adapter | `packages/universal-adapter/src/adapter/RuntimeUniversalAdapter.ts` | Implementado como componente |
| Core Execution Adapter | `packages/runtime-infrastructure/src/adapters/core-execution/CoreExecutionAdapter.ts` | Implementado |
| Core Client | `packages/core-client/src/client/index.ts` | Implementado con transporte interno y HTTP de prueba |
| system-runtime app | `apps/system-runtime/dist/index.js` | Prototipo ejecutable mínimo |
| HTTP API Runtime | inexistente | Pendiente |

## 3. Composición Runtime y ejecución

### Cadena disponible internamente

```text
RuntimeUniversalAdapter
  -> ConsumerRuntimeEntryAdapter
  -> RuntimeApplication
  -> RuntimeOrchestrator
  -> RuntimeBridge
  -> RuntimeServices
  -> CoreExecutionAdapter
  -> CoreClientImpl
  -> CoreHttpExecutionClient
  -> POST /api/v1/ejecutar
  -> Core L1
```

### Conexiones verificadas

- `createRuntimeConsumerEntry()` construye el Entry con Application, Dispatcher y contexto.
- `createRuntimeApplication()` construye Runtime Bridge y Runtime Orchestrator.
- `RuntimeApplication` exige inicialización antes de ejecutar.
- `RuntimeOrchestrator` procesa operaciones locales o delega `core-execution`.
- `RuntimeUniversalAdapter.execute()` delega al `ConsumerRuntimeEntryPort`.
- `CoreExecutionAdapter` delega a `CoreClient.executeCore()`.
- `CoreClientImpl` puede seleccionar transporte interno o HTTP.

El flujo completo puede ejecutarse en tests con dependencias inyectadas y un host Core temporal.

No puede ejecutarse desde `apps/system-runtime` porque la app no importa ni compone estas clases.

### Veredicto

Clasificación:

- lógica interna: **implementada y parcialmente probada**;
- composición de producción: **inexistente**;
- proceso público: **inexistente**;
- host Runtime oficial: **no certificado**.

## 4. HTTP / API

### Listener actual

El listener actual:

- usa Node `http`;
- escucha `PORT`, con default `10000`;
- sirve únicamente `/health`;
- responde `404` a cualquier otra ruta.

No hay una API Runtime.

### Health

El `/health` actual solo refleja una respuesta fija y no inspecciona:

- Universal Adapter;
- Runtime Application;
- Core Client;
- Core L1;
- seguridad;
- bootstrap.

Se recomienda diferenciar más adelante:

- `GET /health/live`: proceso HTTP vivo;
- `GET /health/ready`: Runtime inicializado y dependencias mínimas disponibles;
- `GET /health/startup`: arranque y bootstrap gobernado completados.

Estos endpoints no deben implementarse todavía en esta fase.

### Contrato mínimo de producción

El contrato mínimo propuesto debe preservar los contratos existentes y añadir solo transporte externo:

- autenticación del consumidor o principal de servicio;
- `requestId` correlacionado;
- `consumerId` confiable;
- contexto inicial;
- operación discriminada;
- `timestamp`;
- identificación de acción y capacidad;
- referencia de solicitud;
- respuesta Runtime versionada;
- error HTTP Problem Details;
- correlación en cabeceras.

El payload de negocio puede permanecer dentro de `solicitud.cuerpo`.

No se deben modificar los contracts actuales durante esta fase.

## 5. Core Client

### Transporte actual

`CoreClientImpl` soporta:

- `internal`: transporte simulado para desarrollo/tests;
- `http`: transporte real contra el endpoint HTTP Core.

El transporte HTTP:

- exige liveness `/health/live`;
- usa `POST /api/v1/ejecutar`;
- envía `X-Request-ID`;
- valida request/response wire;
- valida tamaño máximo;
- valida JSON, UTF-8 y Content-Type;
- controla timeout de conexión y respuesta;
- diferencia configuración, status, transporte y contrato.

### Configuración

El transporte HTTP actual solo acepta:

- `http://127.0.0.1`;
- `environment: 'test'`;
- `allowInsecureLoopback: true`.

Por tanto, no es una conexión productiva configurable por endpoint externo.

### Estado hacia Core L1

El Core Client puede comunicarse con un host Core temporal y fue probado con una respuesta real de Core Runtime.

No está listo para producción porque falta:

- endpoint Core externo seguro;
- transporte TLS/mTLS u otra autenticación aprobada;
- configuración desde entorno/secretos;
- readiness real;
- mecanismo productivo de principal de service;
- política de reintentos;
- manejo operativo de ambigüedad de ejecución.

El cliente sí preserva Core L1: no transforma ni implementa su lógica.

## 6. Seguridad

### Identidad

Faltan:

- issuer OIDC aprobado;
- JWKS;
- validación de firma;
- issuer/audience/expiración/claims;
- vínculo gobernado issuer-subject -> consumidor/identidad;
- principal autenticado propagado a Runtime.

`consumerId` e `identityId` presentes en el contrato son referencias opacas, no credenciales por sí mismas.

### Autorización

Existe una autorización local como binding, pero no se aprobó que todas las solicitudes dependan de esa misma autoridad.

Core L1 sigue siendo la autoridad soberana prevista.

El Runtime debe:

- no deducir referencias;
- no cambiar `ExecutionRequestWire`;
- no aprobar en nombre de Core;
- presentar identidad y autorización ya verificadas a Core.

### mTLS

No existe:

- certificado cliente;
- CA;
- trust bundle;
- validación SAN/hostname;
- identidad de workload;
- terminación TLS.

No hay código HTTP externo habilitado en el cliente para presentar certificado.

### OIDC

No existe:

- librería de JWKS;
- validador JWT;
- token outbound;
- cache/rotación de llaves;
- audience específica.

### Secretos

No existe configuración de secretos en este repositorio.

La carga de secretos debe hacerse fuera del Runtime por infraestructura L0 y mantenerse como configuración runtime:

- endpoint Core;
- trust bundle;
- credenciales/certificados;
- issuer/audience;
- timeouts;
- límites.

No deben almacenarse secretos en código o en los contratos.

## 7. Bloqueos actuales

1. `apps/system-runtime` no tiene package manifest ni source reproducible.
2. No existe composición de producción.
3. No existe HTTP API Runtime.
4. No existe endpoint público de ejecución.
5. No existe Universal Adapter desplegado.
6. No existe Admission gobernada de producción.
7. No existe runtime identity principal.
8. No existe autenticación OIDC/mTLS.
9. El Core Client solo soporta loopback en modo HTTP.
10. `/health/ready` no existe.
11. No existe shutdown controlado.
12. Runtime Platform no tiene source/package integrado.
13. Los bindings comerciales, workspace y license no tienen una composición gobernada productiva.
14. No existe observabilidad: trace, métricas, logs estructurados y redacción.
15. No existe timeout/retry/dead-letter/ambigüedad de ejecución definida para servicio.

## 8. Arquitectura objetivo

La arquitectura objetivo debe respetar la dirección confirmada:

```text
Consumidor L2
  |
  v
System Runtime L2
  |
  v
Runtime Application
  |
  v
Runtime Bridge
  |
  v
Universal Adapter
  |
  v
Core Client
  |
  v
System Core L1
```

Responsabilidades:

- `apps/system-runtime`: proceso, listener, autenticación de entrada, composición, lifecycle y observabilidad;
- Runtime Application: admisión, orquestación y ejecución;
- Runtime Bridge: resolución de servicios Runtime;
- Universal Adapter: frontera única y extensible para consumidores;
- Core Client: comunicación técnica hacia Core;
- Core L1: autoridad soberana, sin modificación.

Commercial Provisioning debe habilitar workspace/licensing fuera de la soberanía del Core.

Los consumidores deben operar sin conocer ni importar Core.

## 9. Dependencias faltantes

### Diseño

- contrato externo Runtime;
- modelo de autenticación;
- modelo de principal consumidor;
- definición de readiness;
- definición de ownership por operación.

### Implementación futura

- source y package de `apps/system-runtime`;
- composition root de producción;
- binding de Admission;
- binding de Consumer Registry;
- binding Universal Adapter;
- binding Core Client;
- endpoint de ejecución;
- endpoints de health;
- logging/tracing;
- graceful shutdown.

### Seguridad

- trust bundle;
- mecanismo de autenticación;
- certificados o OIDC;
- secretos administrados;
- vínculo identidad-consumidor.

### Operación

- configuración de entorno;
- límites de request;
- timeout y retry;
- métricas;
- probe readiness;
- despliegue y autoscaling.

### Validación

- arranque;
- liveness/readiness;
- Consumer -> Runtime -> Core;
- resultado no ambigüo;
- timeout;
- shutdown;
- seguridad;
- compatibilidad con contratos Core.

## 10. Plan hacia producción

### Fase 1 — Convertir apps/system-runtime en ejecutable oficial

Condiciones de salida:

- source y package propios;
- scripts build/start/test;
- composition root de producción;
- proceso que inicializa Universal Adapter y Runtime Application;
- health live y readiness;
- shutdown controlado;
- configuración externa sin secretos en código.

No modificar Core ni los contratos en esta fase.

### Fase 2 — Certificar flujo

Recorrido obligatorio:

```text
Consumer
  -> Runtime L2
  -> Universal Adapter
  -> Runtime Entry/Application
  -> Core Execution Adapter
  -> Core Client
  -> Core L1
```

Condiciones de salida:

- una prueba de integración persistente;
- correlación extremo a extremo;
- resultado Core íntegro;
- error y timeout trazados;
- Admission y trust revisados.

### Fase 3 — Dockerización

Condiciones de salida:

- imagen reproducible;
- usuario no privilegiado;
- health checks;
- configuración por entorno;
- secretos inyectados por plataforma;
- runtime del host sin lógica de infraestructura.

Core no se incluye ni modifica.

### Fase 4 — Staging

Condiciones de salida:

- Core staging disponible;
- trust entre Runtime y Core activo;
- autenticación validada;
- consumer test registrado;
- readiness real;
- métricas y logs;
- prueba de fallo y shutdown.

### Fase 5 — Producción

Condiciones de salida:

- identidad y autorización certificadas;
- certificados/llaves gestionados;
- Core productivo listo;
- SLO y alertas;
- rollout y rollback;
- owner operativo;
- auditoría de ejecución.

## 11. Gates de decisión

Antes de iniciar implementación:

| Gate | Estado |
|---|---|
| Source reproducible de apps/system-runtime | Bloqueado |
| Composition root productiva | Bloqueado |
| Contrato externo Runtime | Bloqueado |
| Admission gobernada | Bloqueado |
| Trust identity/consumer | Bloqueado |
| Core Client productivo | Bloqueado |
| Lifecycle/shutdown | Bloqueado |
| Observabilidad | Bloqueado |

No iniciar Docker ni staging hasta cerrar estos gates.

## 12. Próximo paso recomendado

El próximo trabajo debe ser un diseño de composición y contrato externo, no implementación.

Debe definirse primero:

1. el entry point exacto de `apps/system-runtime`;
2. el contrato HTTP mínimo;
3. el modelo de autenticación consumidor/workload;
4. el principal que puede invocar cada operación;
5. el vínculo identidad-consumidor;
6. la configuración Core productiva;
7. el lifecycle y readiness;
8. el composition root que conecta todos los packages.

Solo después puede comenzar Fase 1.

## Conclusión

Los packages contienen la lógica necesaria para una integración interna y están probados por tests de flujo.

El faltante principal no es una nueva arquitectura paralela sino la ejecución oficial:

- aplicación Runtime reproducible;
- composición de producción;
- API pública;
- trust;
- lifecycle;
- operación.

El sistema no está listo para iniciar implementación productiva todavía.

Permanece el bloqueo principal: cerrar contrato, identidad, admisión y composición antes de crear el host, endpoints o Docker.
