# Readiness de producción de apps/system-runtime

## Alcance

Auditoría de solo lectura de `apps/system-runtime` para determinar si constituye el Runtime L2 ejecutable oficial de Punto Cero System.

No se modificaron archivos, no se creó código o infraestructura, no se inició el servicio y no se realizó ningún commit o push.

## 1. Estado actual

`apps/system-runtime` no es actualmente una aplicación Runtime L2 completa.

Contenido observable:

- directorio `dist/`;
- archivo generado `dist/index.js`;
- directorio `node_modules/`;
- sin `package.json`;
- sin archivo fuente `src`;
- sin configuración TypeScript propia;
- sin script de build, start o test.
- sin conexión a los packages:
  - `runtime-application`;
  - `runtime-bridge`;
  - `runtime-services`;
  - `runtime-contracts`;
  - `universal-adapter`;
  - `core-client`.

El único contenido ejecutable es un bundle JavaScript generado.

## 2. Evidencia encontrada

### Estructura

La estructura real es:

```text
apps/system-runtime/
  dist/
    index.js
  node_modules/
```

No existe:

- `package.json`;
- `src/index.ts`;
- `tsconfig.json`;
- directorio de tests;
- Dockerfile;
- configuración de entorno;
- manifiesto de despliegue.

### Entry point generado

`apps/system-runtime/dist/index.js` contiene una llamada directa:

```text
main().catch(...)
```

Esto significa que existe un entrypoint compilado, pero no una aplicación fuente reproducible ni un manifiesto que declare cómo ejecutarlo.

El bundle importa `http` de Node y contiene una clase `RuntimeBootstrapImpl` incorporada durante la compilación.

La clase proviene conceptualmente de `../../packages/runtime-platform/src/bootstrap/runtime-bootstrap.ts`, pero no existe actualmente en el workspace un package `runtime-platform` con package.json ni fuente en `src`.

Solo existen artefactos generados bajo `packages/runtime-platform/dist/`.

### Servidor HTTP

El bundle define:

```text
PORT = process.env.PORT || 10000
```

Después inicia:

- `Node http.createServer`;
- `GET /health`;
- respuesta `200` con `{ status: "ok", service: "punto-cero-system-runtime" }`;
- `404` para cualquier otra URL.

No hay endpoint de consumidor ni de ejecución.

No existe `POST /api/v1/ejecutar`, Universal Adapter, Admission, Runtime Application, Core Client ni comunicación con Core.

### Ejecución persistente

El proceso puede mantenerse vivo porque `server.listen()` mantiene el event loop activo.

Sin embargo, esta persistencia es solo el ciclo de vida de un servidor HTTP de demostración.

No ejecuta ni compone el Runtime L2 funcional.

### Git

`dist/` y `node_modules/` están excluidos por reglas de `.gitignore`:

- `dist/`;
- `node_modules/`.

No existe evidencia de que una aplicación fuente reproducible esté versionada en `apps/system-runtime`.

## 3. Arquitectura real

### Arquitectura encontrada en system-runtime

```text
Node HTTP
  |
  v
GET /health
  |
  v
Estado interno RuntimeBootstrapImpl
```

`RuntimeBootstrapImpl` recibe una plataforma ficticia con funciones:

- `initialize()`;
- `shutdown()`;
- storage vacío;
- builder vacío;
- factory vacío.

No implementa:

- Consumer Entry;
- Universal Adapter;
- Runtime Application;
- Runtime Bridge;
- Runtime Services;
- Core Execution;
- Core Client.

### Arquitectura L2 existente fuera de system-runtime

La implementación real encontrada está distribuida en packages:

```text
Consumer
  |
  v
RuntimeUniversalAdapter
  |
  v
ConsumerRuntimeEntryAdapter
  |
  v
RuntimeApplication
  |
  v
RuntimeOrchestrator
  |
  v
CoreExecutionAdapter
  |
  v
CoreClientImpl
  |
  v
CoreHttpExecutionClient
  |
  v
Core L1
```

Esta cadena existe en código de packages y pruebas, pero no está integrada en `apps/system-runtime`.

## 4. Flujo de ejecución

### Flujo ejecutado por apps/system-runtime

1. Node carga `dist/index.js`.
2. Ejecuta `main()`.
3. Construye un `RuntimeBootstrapImpl` con una plataforma mínima falsa.
4. llama `initialize()`.
5. cambia el estado interno a `RUNNING`.
6. abre el servidor HTTP.
7. responde `/health`.

### Flujo que no existe

1. no recibe solicitudes de consumidores;
2. no transforma una solicitud Universal;
3. no crea un Consumer Integration Request;
4. no ejecuta Admission;
5. no crea Runtime Execution Request;
6. no despacha Runtime Application;
7. no llama Runtime Bridge;
8. no usa CoreExecutionAdapter;
9. no usa CoreClient;
10. no comunica con Core L1.

Por tanto, el flujo actual no coincide con la arquitectura confirmada de Runtime L2.

## 5. Validación por fase

### 1. ¿Existe package.json propio?

No.

No puede declarar dependencias, scripts, entrypoint o versión reproducible.

Estado: **inexistente**.

### 2. ¿Tiene source real o solo dist generado?

Solo tiene `dist/index.js`.

Estado: **solo dist generado**.

### 3. ¿Tiene entrypoint ejecutable?

Sí, `dist/index.js` contiene `main()`.

Pero el entrypoint no pertenece a una aplicación fuente versionada ni compone el Runtime L2.

Estado: **entrypoint mínimo/prototipo**.

### 4. ¿Inicia un proceso persistente?

Sí, mediante `http.createServer().listen(...)`.

Esto mantiene el proceso vivo, pero solo sirve `/health`.

Estado: **persistencia mínima**.

### 5. ¿Tiene servidor HTTP/API?

Tiene un servidor HTTP mínimo.

No tiene API funcional.

Estado: **servidor de health demo, sin API L2**.

### 6. ¿Depende correctamente de los packages runtime?

No.

No importa ni compone:

- `runtime-application`;
- `runtime-bridge`;
- `runtime-services`;
- `runtime-contracts`;
- `universal-adapter`;
- `core-client`.

En su lugar, incluye una implementación incorporada de `RuntimeBootstrapImpl` y una plataforma ficticia.

Estado: **inexistente**.

## 6. Validación de integración

| Conexión | Archivo | Función/clase | Contrato utilizado | Estado |
|---|---|---|---|---|
| apps/system-runtime -> runtime-application | No existe integración | No existe | No existe | Inexistente |
| runtime-application -> universal-adapter | `packages/runtime-application/src/composition/createRuntimeConsumerEntry.ts` -> `packages/universal-adapter/src/adapter/RuntimeUniversalAdapter.ts` | `createRuntimeConsumerEntry`, `ConsumerRuntimeEntryAdapter` | `ConsumerRuntimeEntryPort`, `ConsumerIntegrationRequest` | Conectado internamente fuera de app |
| universal-adapter -> runtime-bridge | No existe conexión directa | `RuntimeUniversalAdapter` delega al Entry, no al Bridge | `ConsumerRuntimeEntryPort` | Parcial por composición interna |
| runtime-application -> runtime-bridge | `packages/runtime-application/src/composition/createRuntimeApplication.ts` | `createRuntimeApplication`, `RuntimeBridge` | `RuntimeServiceBindings` | Conectado internamente |
| runtime-bridge -> core-client | `packages/runtime-infrastructure/src/adapters/core-execution/CoreExecutionAdapter.ts` | `RuntimeOrchestrator`, `CoreExecutionAdapter`, `CoreClientImpl` | `CoreExecutionPort`, `ExecutionRequestWire` | Conectado en paquete y pruebas |
| apps/system-runtime -> runtime-platform | Bundle embebido de `RuntimeBootstrapImpl` | `RuntimeBootstrapImpl.initialize()` | Interface implícita local | Parcial/inventada |

La dirección real no está implementada dentro de `apps/system-runtime`; está dentro de los packages.

## 7. Validación de producción

### Proceso ejecutable

Existe un proceso Node mínimo basado en el bundle.

No es reproducible como app del workspace.

Estado: **prototipo ejecutable mínimo**.

### Configuración

Solo usa `PORT`.

No usa configuración para:

- endpoint Core;
- versión Core;
- transporte;
- ambiente;
- timeout;
- autenticación;
- CORS;
- red;
- TLS;
- observabilidad.

Estado: **insuficiente**.

### Variables necesarias

Solo se reconoce `PORT`.

No existen variables para Core ni credenciales.

Estado: **parcial**.

### Manejo de errores

El `main()` tiene `.catch(...)` y termina el proceso con código `1`.

No existe:

- clasificación de errores HTTP;
- reintentos;
- manejo de operación Core;
- manejo de timeout;
- corrupción de respuesta;
- errores de configuración Runtime.

Estado: **básico**.

### Health/readiness

Existe `/health` que siempre representa readiness simplificado con estado interno.

No existe `/health/live` ni `/health/ready`.

No verifica:

- Universal Adapter;
- Runtime Application;
- Core Client;
- Core L1;
- bootstrap gobernado;
- dependencias externas.

Estado: **solo demo health**.

### Logging

Solo usa `console.log` y `console.error`.

No existe:

- logging estructurado;
- trace ID;
- request ID;
- niveles;
- redacción;
- integración con observabilidad.

Estado: **básico**.

### Shutdown limpio

No registra `SIGTERM`, `SIGINT` ni hooks de shutdown.

No conserva ni cierra el servidor HTTP.

No llama `RuntimeApplication.shutdown()`, `UniversalAdapter.shutdown()` ni `CoreClient.close()`.

Estado: **inexistente**.

## 8. Bloqueadores

1. No existe package.json ni reproducción automatizada.
2. No existe source versionado; solo un dist generado.
3. No existe composición de Runtime-Application ni Universal Adapter.
4. No existe Runtime Bridge en el proceso.
5. No existe Core Client en el proceso.
6. No existe endpoint de solicitud.
7. No existe Admission gobernada.
8. No existe autenticación de consumidores o workloads.
9. No existe configuración Core productiva.
10. No existe readiness real.
11. No existe shutdown limpio.
12. El `runtime-platform` referenciado no existe como package fuente integrado.
13. El bundle contiene una plataforma ficticia, no `RuntimePlatform` real.
14. El servidor actual no puede afirmar ejecución L2.

## 9. Decisión recomendada

La opción correcta es **B) Solo demo/prototipo**.

`apps/system-runtime` no debe certificarse todavía como Runtime L2 oficial productivo.

No es recomendable:

- **C) fusionarlo con otro componente**;
- **D) mantenerlo como paquete interno**.

La ubicación futura puede seguir siendo `apps/system-runtime`, pero debe recrearse como una aplicación ejecutable real con source, package y composición de producción.

Se recomienda mantener separadas las siguientes responsabilidades:

```text
apps/system-runtime
  - host HTTP
  - lifecycle
  - composición de producción
  - configuración
  - observabilidad
  - authn/authz de entrada

packages/runtime-application
  - ejecución y orquestación

packages/universal-adapter
  - frontera única de consumidores

packages/runtime-bridge
  - acceso a servicios Runtime

packages/core-client
  - comunicación con Core L1

punto-cero-platform-infrastructure
  - despliegue y operación L0
```

## 10. Próximos pasos

Antes de convertirlo en Runtime oficial:

1. decidir si `apps/system-runtime` reemplaza o elimina el prototipo actual;
2. añadir package, source, build y scripts reproducibles;
3. incorporar explícitamente las dependencias workspace necesarias;
4. crear la composición de producción de:
   - Universal Adapter;
   - Consumer Runtime Entry;
   - Admission;
   - Runtime Application;
   - Runtime Bridge;
   - Runtime Services;
   - Core Execution Adapter;
   - Core Client;
5. definir el punto público y el contrato externo;
6. aprobar autenticación y procedencia de identidad/consumidor;
7. configurar un transporte Core seguro;
8. implementar `/health/live` y `/health/ready`;
9. añadir correlación, logging estructurado, timeout y errores;
10. registrar shutdown y cerrar todos los recursos;
11. agregar pruebas de arranque y una prueba extremo a extremo a Core real;
12. solo después certificar `apps/system-runtime` como Runtime L2 productivo.

## Conclusión

`apps/system-runtime` hoy es un servidor Node mínimo de demostración.

Mantiene un proceso y expone `/health`, pero no contiene la cadena Universal Adapter -> Runtime Application -> Runtime Bridge -> Core Client.

Por tanto, no es todavía el Runtime L2 ejecutable oficial de Punto Cero System.
