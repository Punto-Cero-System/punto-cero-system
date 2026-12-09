# Estado de integración del Runtime L2

## Alcance

Auditoría de integración de solo lectura del Runtime L2 existente en `C:\Users\darwi\punto-cero-system`.

Objetivo: determinar qué partes están implementadas, qué falta para ejecutar solicitudes de consumidores contra Core L1 y qué decisiones de diseño y ownership deben cerrarse antes de implementar el Runtime productivo.

No se modificaron contratos ni archivos de implementación. No se creó ningún servicio, endpoint, Dockerfile, commit ni push.

## Resumen ejecutivo

El Runtime L2 tiene una integración interna relevante, pero no está convertido en una plataforma ejecutable persistente.

Existe una cadena funcional dentro de paquetes y pruebas:

```text
RuntimeUniversalAdapter
  -> ConsumerRuntimeEntryAdapter
  -> RuntimeApplication
  -> RuntimeOrchestrator
  -> CoreExecutionAdapter
  -> CoreClientImpl
  -> CoreHttpExecutionClient
  -> POST /api/v1/ejecutar
  -> Core L1
```

La integración está parcialmente validada por pruebas locales. No existe todavía:

- un proceso HTTP de Runtime que permanezca vivo;
- una aplicación de entrada pública y persistente;
- una composición de producción de dependencias;
- autenticación productiva entre L2 y Core;
- bootstrap gobernado de identidades, consumidores y capacidades;
- integración HTTP de las aplicaciones consumidoras reales.

Clasificación global: **Runtime distribuido y parcialmente ejecutable como biblioteca, no como servicio productivo**.

## Arquitectura actual

### Principios activos

La estructura implementada preserva la dirección de dependencia principal:

```text
Consumidores
  |
  v
Universal Adapter
  |
  v
Runtime L2
  |
  v
Core Client
  |
  v
Core L1
```

El SDK no puede modificar Core. El Universal Adapter delega al Entry del Runtime. El Runtime delega ejecución Core únicamente mediante `CoreExecutionPort` y `CoreExecutionAdapter`.

## Flujo encontrado por etapa

| Etapa | Archivo principal | Responsabilidad | Contrato utilizado | Dependencia | Estado |
|---|---|---|---|---|---|
| Consumidor | `packages/sdk/src/client/PuntoCeroClient.ts` | Fachada SDK para resolver consumidores, workspaces, capacidades y contexto | `PuntoCeroClientConfig`, `RuntimeUniversalAdapter` | Universal Adapter | Parcial |
| Consumer Entry | `packages/runtime-application/src/application/ConsumerRuntimeEntryAdapter.ts` | Recibe la integración del consumidor, admite contexto, genera request ID y despacha | `ConsumerIntegrationRequest`, `ConsumerRuntimeEntryPort`, `RuntimeContextAdmissionPort` | Admission, Dispatcher, Runtime Application | Implementado internamente |
| Entrada de composición | `packages/runtime-application/src/composition/createRuntimeConsumerEntry.ts` | Compone context carrier, application, dispatcher y entry | `RuntimeApplicationDependencies` | Runtime Application, Runtime Bridge, Runtime Services, Runtime Infrastructure | Implementado internamente |
| Universal Adapter | `packages/universal-adapter/src/adapter/RuntimeUniversalAdapter.ts` | Punto abstracto común para consumidores; lifecycle y delegación | `ConsumerAdapter`, `UniversalConsumerAdapter`, `ConsumerIntegrationRequest` | `ConsumerRuntimeEntryPort` | Implementado como componente |
| Runtime Application | `packages/runtime-application/src/application/RuntimeApplication.ts` | Lifecycle y ejecución de operaciones | `RuntimeApplicationOperation`, `RuntimeApplicationResult` | Runtime Orchestrator | Implementado internamente |
| Runtime Orchestrator | `packages/runtime-application/src/orchestration/RuntimeOrchestrator.ts` | Selecciona operación local o Core | `RuntimeApplicationOperation` | Runtime Bridge, servicios locales, `CoreExecutionPort` | Implementado parcialmente |
| Runtime Bridge | `packages/runtime-bridge/src/bridge/RuntimeBridge.ts` | Traduce operaciones a servicios Runtime existentes | `RuntimeRequest`, `RuntimeResponse` | Runtime Service Adapter | Implementado localmente |
| Runtime Services | `packages/runtime-services/src/` | Resolución local de contexto, consumidor, workspace, licencia, capacidad y autorización | Contratos Runtime existentes | Providers/adapters inyectados | Parcial: muchos bindings dependen de composición de prueba o in-memory |
| Core Execution Adapter | `packages/runtime-infrastructure/src/adapters/core-execution/CoreExecutionAdapter.ts` | Único adaptador Runtime hacia Core | `CoreExecutionPort`, `ExecutionRequestWire`, `ExecutionResultWire` | Core Client | Implementado |
| Core Client | `packages/core-client/src/client/index.ts` | Cliente oficial y selección de transporte | `CoreClient`, `CoreClientConfig` | Comunicación HTTP o interna | Implementado parcialmente |
| Transporte HTTP | `packages/core-client/src/http/execution-client.ts` | Envía ejecución y liveness a Core | HTTP JSON y wire oficial | Fetch, endpoint loopback de prueba | Implementado solo para prueba/loopback |
| Core L1 | Repositorio Core externo | Autoridad final de ejecución, admisión, identidad, contexto, autorización y capacidad | `ExecutionRequestWire`, `ExecutionResultWire` | Host HTTP Core | Integrado en pruebas; pendiente como integración productiva |

## Flujo real

### 1. Inicio

El SDK expone `PuntoCeroClient`, que contiene clientes para consumidor, workspace, capacidades y contexto.

El SDK no expone actualmente un método público de ejecución genérico hacia Runtime.

El método principal encontrado en el SDK es de resolución/contexto, no el flujo completo de ejecución del consumidor.

### 2. Consumer Entry

`RuntimeUniversalAdapter.execute()` delega directamente a `ConsumerRuntimeEntryPort.execute()`.

`ConsumerRuntimeEntryAdapter.execute()`:

1. recibe `ConsumerIntegrationRequest`;
2. llama a `RuntimeContextAdmissionPort`;
3. crea un ID de ejecución UUID;
4. construye `RuntimeExecutionRequest`;
5. lo entrega a `RuntimeExecutionDispatcher`.

### 3. Admission

Admission recibe:

- `consumerId`;
- `initialContext`;
- operación;
- request ID.

El contrato permite admitir o rechazar, pero no contiene una implementación productiva confirmada de credenciales, JWT/JWKS, mTLS o vínculo autenticado identidad-consumidor.

### 4. Dispatcher y Application

El dispatcher usa un `AsyncLocalRuntimeRequestContextCarrier` para transportar el envelope de contexto a la ejecución asíncrona.

`RuntimeApplication` exige `initialize()` antes de ejecutar y delega al orquestador.

Esto es una ejecución de aplicación real, pero su instancia vive en memoria dentro de la composición que la construye.

### 5. Orquestación

`RuntimeOrchestrator` soporta siete tipos de operación:

- `consumer-context`;
- `workspace-context`;
- `capabilities`;
- `license-context`;
- `provisioning`;
- `authorization`;
- `core-execution`.

Solo `core-execution` atraviesa `CoreExecutionAdapter`.

Las demás operaciones pueden seguir resoluciones locales. Por tanto, el Runtime no convierte todavía todas las solicitudes en una sola trayectoria gobernada por Core.

### 6. Ejecución Core

`CoreExecutionAdapter.execute()` delega a `CoreClient.executeCore()`.

Si el cliente está conectado por HTTP:

1. valida el wire;
2. serializa la solicitud;
3. realiza liveness al inicializar;
4. envía `POST /api/v1/ejecutar`;
5. valida Content-Type, `X-Request-ID`, longitud y estructura de resultado;
6. devuelve `ExecutionResultWire` sin transformación semántica.

## Validación de ejecución

### 1. ¿Existe una función única que reciba una solicitud del consumidor?

Sí, internamente existe una función única:

```text
RuntimeUniversalAdapter.execute(request)
  -> ConsumerRuntimeEntryPort.execute(request)
```

También existe el Entry como composición única:

```text
createRuntimeConsumerEntry(...)
```

Sin embargo, no existe una función pública persistente expuesta por un servidor HTTP. Actualmente es una API de objetos TypeScript utilizada por tests y posibles integradores.

Estado: **implementado internamente; pendiente como entrada ejecutable pública**.

### 2. ¿Existe un Application Runtime oficial?

Sí, `RuntimeApplication` existe con:

- estado de lifecycle;
- inicialización;
- ejecución;
- shutdown;
- orquestador.

La composición oficial es `createRuntimeApplication()` y `createRuntimeConsumerEntry()`.

Estado: **implementado como paquete de biblioteca**.

### 3. ¿Existe un proceso que pueda mantenerse vivo?

No hay una aplicación fuente confirmada que inicialice una instancia completa y escuché solicitudes.

`apps/system-runtime` contiene:

- solo artefactos `dist`;
- sin `package.json`;
- sin fuente `src`;
- sin composición Universal Adapter/Core Client.

Su `dist/index.js` inicia un servidor `/health` y usa una implementación ficticia de `RuntimePlatform`, pero no recibe solicitudes de consumidor ni ejecuta el flujo L2-Core.

Por otra parte, `apps/gateway/README.md` declara que no existen APIs, conexión Core ni autenticación.

Estado: **pendiente**.

### 4. ¿Dónde debería vivir el servidor/API de Runtime L2?

La recomendación arquitectónica es una aplicación ejecutable dentro de `apps/`, que componga los paquetes Runtime existentes.

La ubicación sugerida conceptualmente es:

```text
apps/system-runtime/
  - proceso/host de servicio
  - endpoint público autorizado
  - composición de producción
  - configuración de Core
  - liveness/readiness
```

Los paquetes deben seguir siendo bibliotecas y contratos:

```text
packages/runtime-application
packages/runtime-bridge
packages/runtime-services
packages/runtime-infrastructure
packages/universal-adapter
packages/core-client
```

El servidor/API no debe vivir en `packages/` ni en `punto-cero-platform-infrastructure`.

La infraestructura puede desplegarlo y observarlo, pero no debe contener su lógica funcional.

### 5. Elección entre opciones

**A) Nueva app dentro de `apps/` — recomendada.**

Razón:

- separa host ejecutable de bibliotecas reutilizables;
- permite un proceso persistente sin convertir los paquetes en servicios;
- preserva ownership de Runtime L2 en el repositorio System.

**B) Package ejecutable dentro de `packages/` — no recomendada.**

Un package puede contener bootstrap, pero no debe asumir ownership del proceso desplegable.

**C) Parte del gateway existente — no disponible.**

El gateway es actualmente documentación sin API ni conexión.

Puede ser una futura fachada externa, pero no puede reemplazar el Runtime ni asumir directamente la ejecución Core.

**D) Otra ubicación — no recomendada.**

No debe ubicarse en el repositorio de infraestructura L0 ni dentro del Portal.

Decisión: **A, con el `apps/system-runtime` existente únicamente como nombre candidato y después de diseñar su reemplazo funcional**.

## Validación de Core Client

### ¿Es cliente real o solo contrato?

Es una combinación de ambas partes:

- `CoreClientImpl` es una implementación ejecutable;
- `CoreHttpExecutionClient` realiza HTTP real;
- `InternalCommunication` es una simulación explícita;
- la interfaz genérica mantiene compatibilidad legacy.

Estado: **cliente real con transporte HTTP limitado a pruebas**.

### ¿Tiene transporte definido?

Sí:

- `internal`;
- `http`.

El transporte HTTP usa Fetch y el endpoint de ejecución oficial.

Pero la configuración HTTP exige:

- `transport: 'http'`;
- `environment: 'test'`;
- `allowInsecureLoopback: true`;
- endpoint `127.0.0.1`.

Por ello no tiene transporte productivo definido.

### ¿Tiene autenticación?

No.

No se encontraron:

- bearer/OIDC;
- JWKS;
- mTLS;
- principal de workload;
- API keys;
- firma de solicitud.

Las cabeceras actuales son solo `Accept`, `Content-Type` y `X-Request-ID`.

Estado: **sin autenticación**.

### ¿Tiene manejo de errores?

Sí, existe manejo estructurado para:

- configuración inválida;
- cliente desconectado;
- transporte no soportado;
- conexión y timeout;
- HTTP status;
- contrato HTTP;
- UTF-8;
- JSON;
- longitud de payload;
- wire validation;
- correlación `X-Request-ID`.

Las pruebas separan:

- no enviado;
- resultado desconocido;
- error contractual.

Estado: **manejo de errores implementado**.

### ¿Puede comunicarse con Core L1?

Sí puede comunicarse con un host Core real para pruebas locales:

- el test inicia Core HTTP temporal;
- el cliente verifica liveness;
- envía el request wire;
- recibe el resultado wire real.

No puede comunicarse de manera productiva fuera de loopback porque el transporte está bloqueado por diseño de entorno.

Estado: **comunicación validada en test; pendiente comunicación productiva**.

## Validación de Universal Adapter

### ¿Es realmente el único punto de entrada?

Internamente sí:

- `RuntimeUniversalAdapter.execute()` delega al único Consumer Runtime Entry;
- no se encontró otro cliente HTTP hacia Core fuera de `packages/core-client`;
- los SDK y consumidores dependen del adapter.

Externamente no:

- no es un endpoint HTTP;
- no existe una instancia/servicio desplegado;
- no existe enforcement a nivel de proceso que impida bypass externos.

Estado: **único punto lógico interno; no único punto público físico**.

### ¿Tiene lógica duplicada?

Hay modelos compatibles pero no se encontró una lógica duplicada de ejecución Core.

Existen dos niveles de integración:

- `RuntimeUniversalAdapter`;
- SDK (`PuntoCeroClient`) como fachada.

El SDK no ejecuta Core directamente y delega al adaptador.

No se encontró una segunda implementación activa de Universal Adapter en `src`.

Estado: **sin duplicación activa detectada**.

### ¿Rompe alguna frontera Core L1?

No.

El adaptador no importa ni modifica Core. Su método ejecuta mediante el Runtime Entry y finalmente por el Core Execution Adapter.

Estado: **frontera preservada**.

### ¿Permite nuevos consumidores sin modificar Core?

Arquitecturamente sí:

- recibe `ConsumerAdapter`;
- acepta metadata y capacidades;
- delega por contratos;
- no contiene lógica jurídica, médica o comercial.

Pero para un consumidor real todavía hacen falta:

- implementación concreta del adapter;
- registro gobernado;
- identidad confiable;
- credenciales;
- wiring de producción.

Estado: **extensible por diseño; integración operativa pendiente**.

## Componentes existentes

### Implementado

- contratos de integración Universal Adapter;
- Consumer Runtime Entry;
- Runtime Application;
- Dispatcher;
- Context carrier;
- Runtime Orchestrator;
- Runtime Bridge;
- Runtime Services;
- Core Execution Adapter;
- Core Client interno;
- transporte HTTP Core limitado;
- wire validation;
- tests unitarios e integración en memoria/loopback.

### Parcial

- composición de producción;
- Admission gobernada;
- resolución real de identidad/consumer;
- políticas de autorización locales;
- provisioning y licensing;
- SDK público;
- lifecycle del host;
- observabilidad de Runtime;
- comunicación Core autenticada.

### Pendiente

- proceso HTTP Runtime persistente;
- endpoint público/único;
- aplicación desplegable en `apps/system-runtime`;
- configuración de entorno productiva;
- credenciales y trust;
- readiness gobernada;
- bootstrap de Core;
- registro real de consumidores;
- integración real One/Legal/Medical/Business;
- infraestructura de retries, métricas y shutdown.

## Qué funciona

1. El Universal Adapter delega correctamente al Consumer Runtime Entry.
2. Admission puede admitir o rechazar una solicitud.
3. El Dispatcher puede preservar contexto por operación asíncrona.
4. Runtime Application ejecuta operaciones y tiene lifecycle.
5. Runtime Orchestrator selecciona ejecución Core.
6. Core Execution Adapter delega a Core Client.
7. Core Client puede ejecutar contra un host Core temporal por HTTP.
8. El wire de entrada y salida se valida antes y después de la comunicación.
9. Los tests verifican respuesta, ID de ejecución y rechazo ante falta de wiring.

## Qué falta

### Diseño ejecutable

- host Runtime persistente;
- servidor HTTP;
- contrato público de API;
- composición de producción;
- arranque y apagado controlado.

### Trust y autorización

- principal autenticado;
- autenticación de service-to-service;
- vínculo identidad-consumidor;
- procedencia aprobada de `consumerId` e `identityId`;
- reglas de acción/capacidad;
- mapeo contractual aprobado.

### Core

- endpoint productivo y estable;
- TLS/mTLS o mecanismo aprobado;
- readiness real;
- autoridad registrada;
- resolución registrada de consumidores e identidades;
- política de reintentos ante ambigüedad de ejecución.

### Operación

- liveness/readiness;
- logs estructurados;
- trazas;
- métricas;
- correlación;
- límites de payload;
- timeout;
- graceful shutdown;
- configuración y secretos administrados fuera del Runtime.

### Consumidores

- adaptadores concretos One, Legal, Medical y Business;
- contrato de autenticación por vertical;
- registro de capacidades;
- integración del SDK con el host.

## Decisiones necesarias de ownership

| Decisión | Owner recomendado |
|---|---|
| Orquestación y ejecución L2 | System Runtime |
| Adaptación universal de consumidores | System Runtime |
| Procedencia de identidad y confianza | System Core gobernante, con Runtime como portador autenticado |
| Resolución de consumidores, capacidades y contexto | Core gobierna; servicios Runtime pueden orquestar solo mientras estén formalmente delegados |
| Provisioning comercial | Commercial Provisioning |
| Despliegue, secretos, red, observabilidad e infraestructura | Platform Infrastructure L0 |
| Experiencias y reglas de dominio vertical | Consumidores One, Legal, Medical y Business |
| Contrato público externo | Diseño joint Runtime/Core/consumidores antes de implementación |

## Separación recomendada

### System Core

Gobierna:

- admisión;
- identidad;
- consumidor;
- contexto;
- autorización;
- capacidad;
- auditoría;
- ejecución.

### System Runtime

Ejecuta:

- entrada Runtime;
- admission;
- dispatcher;
- orquestación;
- bridge;
- comunicación con Core;
- ciclo de vida del proceso.

### Commercial Provisioning

Habilita:

- workspace;
- licencia;
- suscripción;
- provisioning comercial.

No debe ejecutar las decisiones soberanas de Core.

### Consumidores

Operan:

- experiencia;
- dominio vertical;
- invocación del Runtime;
- presentación de resultados.

No deben importar internamente Core ni implementar lógica compartida del Runtime.

## Próximo paso recomendado

Antes de implementar el Runtime ejecutable, cerrar una fase de diseño mínima:

1. aprobar el punto público de entrada;
2. aprobar la aplicación `apps/system-runtime`;
3. aprobar composición de producción separada de composición de prueba;
4. aprobar autenticación entre consumers, Runtime y Core;
5. aprobar procedencia de `referencia_consumidor`, `referencia_identidad`, `accion`, `capacidad` y `solicitud`;
6. definir qué operaciones Runtime permanecen locales y cuáles delegan a Core;
7. confirmar liveness/readiness y lifecycle;
8. definir el contrato público externo sin alterar los contratos Core;
9. implementar el host como un único proceso que componga exclusivamente los packages existentes;
10. validar arranque, ejecución real, timeout, cierre y observabilidad.

No implementar el servicio todavía.

## Conclusión

El Runtime L2 está bien representado internamente como composición de clases y contratos. Su integración con Core fue demostrada en una prueba TypeScript → HTTP → Python → TypeScript.

La brecha principal no es falta de paquetes, sino falta de producto ejecutable:

```text
Paquetes implementados + pruebas exitosas
                    vs
Proceso persistente + entrada pública + trust + composición de producción
```

Por tanto, el siguiente trabajo debe ser una decisión de arquitectura y ownership, seguida por un diseño cerrado del host en `apps/system-runtime`. Solo después puede implementarse el Runtime L2 sin romper las fronteras vigentes.
