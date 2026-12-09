# FASE A6.1 — Cierre técnico de decisiones D1–D11

**Fecha:** 2026-12-01  
**Base:** [A5, versión 0.3.0](A5-contrato-semantico-core-system.md)  
**Estado:** propuesta de cierre técnico; no autoriza cambios a contratos congelados ni implementación.  
**Veredicto:** **NO LISTO** para integración de extremo a extremo. El bloqueo concreto se detalla en §10.

## 1. Alcance y regla de numeración

Se conserva el significado y la numeración exactos de D1–D11 de A5 v0.3.0. Algunos bullets de la solicitud A6 asignan otros temas a esos números: en A5, D3 es la procedencia de `accion`, D6 es la selección del endpoint, D8 es el tratamiento de `constancias` y `comunicacion`, y D10 es la traducción de vocabularios de estado. Para no renumerar ni cambiar decisiones, A6 resuelve esos temas en su decisión A5 correspondiente y trata `Solicitud`, destinatario y representación/versionado HTTP como decisiones transversales.

La A5 ya existía como archivo sin seguimiento en System antes de este trabajo; no se modifica en A6. El estado inicial de ambos repositorios tenía cambios preexistentes, que se preservan.

## 2. Resumen de decisiones

| Decisión A5 | Resolución técnica propuesta | Estado |
|---|---|---|
| D1 — origen de `referencia_consumidor` | Obtenerla únicamente de una afirmación firmada de un emisor de confianza, no del `consumerId` del payload. Core verifica existencia y estado en su Consumer Registry. | Dependencia: emisor y vinculación aún no aprobados |
| D2 — origen de `referencia_identidad` | La misma afirmación firmada porta `consumer_ref` e `identity_ref`; System valida la afirmación, Core valida la referencia de identidad. System no asigna ni crea identidades. | **Bloqueante**: no hay emisor ni vínculo confiable implementado |
| D3 — origen de `accion` | Campo explícito de intención de operación; no se infiere de `resource`, método, capacidad ni nombre de operación. Core aplica sus reglas gobernadas. | Requiere nueva operación System y reglas Core provisionadas |
| D4 — operación Runtime que inicia `ejecutar()` | No reutilizar las seis operaciones existentes. Añadir una operación System dedicada a una solicitud de autorización Core, con acción explícita y una capacidad. | Implementable al resolver D1/D2 |
| D5 — autenticación S2S | mTLS con identidad de servicio validada por Core Host; credenciales administradas y rotadas por la plataforma. Separada de la identidad del consumidor/actor. | Requiere infraestructura |
| D6 — endpoint unificado o por operación | Un endpoint: `POST /api/v1/ejecutar`, que invoca una trayectoria Core completa. | Decidido |
| D7 — reintentos, idempotencia, timeout | Sin reintento automático de POST. Timeout después del envío es resultado desconocido. Usar timeout configurable; el valor actual de 30 s es solo el default del stub. | Decidido; no hay idempotencia Core |
| D8 — `constancias` y `comunicacion` | Preservarlas íntegramente dentro de la respuesta Core; Core sigue siendo su autoridad. En el primer caso, no inventar destinatario: `null` y conservar la determinación de comunicación resultante. | Decidido para el límite interno |
| D9 — preservar determinaciones | Mantener el `ExecutionResult` completo y sin traducción semántica. Separar resultado Core de errores de transporte y de validación. | Decidido |
| D10 — traducción de vocabularios | No traducir estados/enums Core a los tipos reducidos de Runtime. Mantener valores literales Core como strings opacos en la representación TypeScript. | Decidido |
| D11 — capacidad singular/plural | Para v1, aceptar exactamente una capacidad; rechazar cero o varias antes de llamar a Core. No elegir `capabilityIds[0]` ni hacer fan-out implícito. | Decidido |

## 3. D1 y D2 — referencias confiables y afirmación de identidad

### Hechos verificados

- `ConsumerIntegrationRequest.consumerId` y `RuntimeContextInput.identityId` son entradas de Runtime; no constituyen por sí mismas prueba autenticada. El [Universal Adapter](../packages/universal-adapter/src/adapter/RuntimeUniversalAdapter.ts) reenvía la solicitud al entry de Runtime.
- El [Consumer Runtime Entry](../packages/runtime-application/src/ports/ConsumerRuntimeEntryPort.ts) acepta `consumerId` en la solicitud. La admisión recibe ese identificador y contexto inicial; no aparece un verificador de credenciales en el contrato de [Runtime Context Admission](../packages/runtime-application/src/ports/RuntimeContextAdmissionPort.ts).
- Core resuelve consumidor e identidad por separado. [IdentityRuntime](C:/Users/darwi/punto-cero-system-core/core/identity/runtime.py) exige que el consumidor ya esté resuelto, luego verifica que la referencia de identidad exista y esté habilitada.
- **Core no comprueba que la identidad registrada pertenezca al consumidor resuelto.** El registro de identidad es un mapa de referencia a estado habilitado; la llamada a `resolver` recibe la resolución de consumidor como precondición, no como una relación que valide.

### Decisión

La entrada que habilite una ejecución Core debe recibir una **afirmación firmada** emitida por un proveedor de identidad/ingress designado conjuntamente por System y Core. La misma afirmación debe vincular, como mínimo, `consumer_ref` y `identity_ref` al principal autenticado, con issuer, audience, expiración y sujeto verificables. El consumidor no puede declarar ni sobreescribir esos valores en el payload.

1. El ingress de System valida firma, issuer permitido, audience de System, expiración y demás restricciones temporales.
2. System extrae literalmente las dos referencias de la afirmación validada; no las deriva, inventa ni conserva en una tabla propia.
3. Core Consumer Registry confirma que `consumer_ref` existe y está habilitado.
4. Core Identity confirma que `identity_ref` existe y está habilitada, después de la resolución de consumidor.
5. El emisor de la afirmación es responsable de asegurar que ese par corresponde al principal autenticado. No se puede afirmar que Core valida esa relación con la implementación actual.

**Límite de autoridad:** la afirmación externa acredita el principal y el vínculo declarado; no crea ni habilita consumidores o identidades. La existencia y vigencia siguen siendo decisión de Core. Si la asociación consumidor-identidad debe ser verificada exclusivamente por Core, esta solución no basta: se requiere autorización explícita para diseñar esa capacidad en Core, fuera del alcance congelado de A6.

**Cambios futuros:** System necesita una frontera de autenticación confiable que inyecte un principal verificado fuera de los campos controlados por el consumidor y lo transporte hasta la operación Core. El equipo de seguridad/gobierno debe designar el issuer y el proceso de aprovisionamiento de sus claims. No se encontró tal issuer ni flujo en los repositorios.

## 4. D3 y D4 — acción y primera operación Runtime

### Hechos verificados

- La operación Runtime `authorization` contiene `context`, `capability` y `resource`; no contiene `accion`. Core, en cambio, recibe `accion` en su `AuthorizationRequest`. Véanse [Runtime AuthorizationRequest](../packages/runtime-contracts/src/resolution/AuthorizationResolution.ts) y [Core AuthorizationRuntime](C:/Users/darwi/punto-cero-system-core/core/authorization/runtime.py).
- Core compara la acción recibida con reglas gobernadas. Sin acción emite `INDETERMINATE`; sin regla gobernada también emite `INDETERMINATE`. Las reglas se configuran mediante `CoreRuntime.definir_regla`; no existe en System un catálogo equivalente verificado.
- La resolución de Capability ocurre solo después de autorización favorable y resuelve una referencia exacta; Core no prueba que una capacidad conceda o corresponda a una acción determinada.
- El [RuntimeOrchestrator](../packages/runtime-application/src/orchestration/RuntimeOrchestrator.ts) dirige la operación Runtime `authorization` a un servicio local. No invoca `CoreRuntime`. `CoreAuthorizationAdapter` es un alias de tipo, no un adaptador HTTP.

### Decisión

No mapear `resource` a `accion`, ni derivar una acción del nombre de método, operación, capacidad o payload. La operación Core futura debe expresar explícitamente la acción que el consumidor solicita; Core conserva en exclusiva el juicio de esa acción. Una acción no registrada debe conservar la determinación de Core (`INDETERMINATE`), nunca convertirse en autorización implícita.

Ninguna de las seis operaciones actuales es un origen completo y compatible para `CoreRuntime.ejecutar()`. La primera integración propuesta es una **nueva operación System dedicada a autorización mediante la trayectoria Core completa**, no una reinterpretación de `consumer-context`, `capabilities` ni del `authorization` existente. La entrada llevará acción explícita, una referencia de capacidad y un payload de operación JSON; identidad y consumidor provendrán de D1/D2.

Esta llamada ejecuta la trayectoria completa de Core, no una autorización aislada: admisión, consumidor, identidad, contexto, autorización y resolución de capacidad. Workspace, licencia y provisioning permanecen fuera de esta integración; no deben convertirse artificialmente en etapas de `ejecutar()`.

**Cambios futuros:** nuevo caso de uso/ramal de operación en Runtime Application y un `CoreExecutionAdapter` en infraestructura Runtime. Mantener las operaciones Runtime locales actuales separadas. La activación exige una regla Core gobernada para la acción de prueba y referencias existentes en Core.

## 5. Solicitud y correlación (decisión transversal)

`Solicitud` es el cuerpo opaco presentado a Gateway; no es el contexto Core ni la decisión de autorización. Para la operación dedicada:

- `solicitud.cuerpo` será un objeto JSON del payload de esa operación, con un discriminador estable de la operación System y el payload original. No incluirá tokens, secretos, identidad derivada ni datos de autenticación.
- El adaptador solo aceptará valores JSON. No serializará objetos TypeScript arbitrarios ni agregará metadatos que puedan confundirse con semántica Core.
- `solicitud.referencia` usará el UUID interno generado por `ConsumerRuntimeEntryAdapter` para la ejecución. El código actual ya genera `executionRequestId` con `randomUUID()` y lo propaga al Dispatcher.
- El `requestId` externo de `ConsumerIntegrationRequest` se conserva como correlación de System, pero no se toma como identidad, idempotency key ni referencia Core.
- `ExecutionResult.referencia_ejecucion` se conserva tal como Core la produce. La referencia Core sirve para trazabilidad, no garantiza deduplicación.

Esto preserva el límite entre entrada pública y referencia de ejecución; no modifica el contrato Core. Core Gateway sigue siendo quien admite o rechaza la `Solicitud`.

## 6. D5 y D6 — autenticación S2S y endpoint

### D5 — autenticación de servicio

**Decisión: mTLS**, con identidad de workload del Core Client y validación de esa identidad en Core HTTP Host. La plataforma de despliegue provisiona, rota y revoca certificados; Core Host limita el acceso a la identidad System autorizada. No aceptar una cabecera de identidad reenviada por el consumidor ni usar la credencial S2S como prueba de identidad del actor.

La autenticación de entrada L2 (afirmación de D1/D2) y la autenticación System→Core son credenciales y límites distintos. No reenviar al Core token de actor como credencial del servicio. No se encontró mTLS, JWT de ingress ni autenticación HTTP implementada en los componentes revisados. Si la plataforma no puede ofrecer mTLS y verificación del peer hasta Core Host, no desplegar la ruta; no degradar silenciosamente a una API key compartida.

### D6 — endpoint

**Decisión: un solo endpoint** `POST /api/v1/ejecutar`, con `ExecutionRequest` como entrada de la operación completa y `ExecutionResult` como respuesta Core. No crear endpoints por determinación o por módulo: Core expone un solo port de ejecución y cada llamada atraviesa su trayectoria.

- Resultado de Core, incluidos outcomes desfavorables: HTTP 200 con el `ExecutionResult` completo.
- JSON inválido o representación incompatible antes de ejecutar: HTTP 400, sin fabricar resultado Core.
- Peer no autenticado/no permitido: HTTP 401/403.
- Core Host no disponible: HTTP 503; fallo interno inesperado: HTTP 500.
- Los errores HTTP son errores del límite de transporte; no son determinaciones de Core. Una respuesta de error puede usar `application/problem+json`, sin alterar el contrato de ejecución.

El path v1 identifica la versión de representación HTTP. No significa que una evolución de los dataclasses se refleje automáticamente en ambos lenguajes.

## 7. D7 — idempotencia, timeout y reintentos

Core no define idempotencia por referencia. Su `referencia_ejecucion` deriva de la referencia presentada; el contrato no declara unicidad, deduplicación ni replay de resultados. La identidad de la solicitud no equivale a idempotencia.

**Política v1:**

- Sin reintentos automáticos de `POST /api/v1/ejecutar`, incluidos los casos de timeout, 5xx o conexión interrumpida después de iniciar el envío.
- Si se agota el timeout tras el posible envío, System devuelve un error de transporte **resultado desconocido**; no lo transforma en denegación, no afirma que Core no ejecutó y no genera una segunda ejecución automática.
- El `timeout: 30000` del `CoreClientConfig` actual es un valor por defecto de un stub, no un SLO validado. Puede usarse como default inicial configurable; producción requiere medir latencia y acordar el presupuesto de extremo a extremo.
- Se puede usar un circuit breaker para impedir nuevas llamadas durante indisponibilidad. Circuito abierto significa “no enviado”; no usar respuesta alternativa con forma de determinación Core.
- No agregar caché/idempotency store en System ni en el Host. Una garantía de deduplicación futura requeriría contrato y autoridad aprobados; no existe en Core hoy.

## 8. D8 y D9 — preservación de la respuesta

### D8 — constancias, comunicación y destinatario

System recibe y conserva `constancias` en orden y `comunicacion` exactamente como parte del `ExecutionResult`. Core Audit y Notification siguen siendo sus autoridades. System no duplica auditoría, no reemite notificaciones y no descarta esos campos. En v1, no se inventa `destinatario`: se envía `null` si el caso no lo necesita.

Core Notification no detiene la trayectoria; un destinatario ausente se declara como determinación de comunicación inválida. El `NotificationRuntime` por defecto tampoco tiene destinatarios gobernados. La comunicación se preserva y se reporta como tal, sin reclasificarla como éxito o fallo de autorización. Si el primer caso requiere notificar a una posición concreta, esa posición debe estar gobernada y provisionada en Core antes de habilitarla.

No se prescribe persistencia adicional de constancias en System para v1. Core conserva la responsabilidad de Audit. System puede registrar la referencia de correlación, pero no debe volcar datos de identidad, cuerpo o constancias completos a logs sin política de acceso/retención.

### D9 — modelo de retorno

El Core Client devolverá el resultado Core íntegro en un contenedor interno separado de los errores de invocación, por ejemplo:

```text
CoreCall =
  | { kind: "execution"; result: ExecutionResultWire }
  | { kind: "transport-error"; code; sendState: "not-sent" | "outcome-unknown" }
  | { kind: "contract-error"; detail }
```

`ExecutionResultWire` es la representación TypeScript de transporte de los dataclasses propietarios de Core; no es otro contrato de negocio. Debe conservar:

- los campos obligatorios y opcionales, los `null`, las determinaciones parciales, `detencion` y su valor literal;
- cada enum con su `.value` exacto, causas, referencias, contexto, orden de `constancias` y contenido completo de `comunicacion`;
- campos adicionales desconocidos de una versión compatible, sin reconstruir el resultado descartándolos.

La validación de respuesta verifica la estructura requerida; no convierte el resultado a `RuntimeResponse.success`, `allowed/denied` ni booleanos de capacidad. Los errores HTTP, los errores de validación local y el resultado de Core son variantes diferentes. La decisión sobre exponer campos Core a consumidores L2 es política de presentación posterior; no autoriza filtrar ni mutar la copia interna que atraviesa System.

## 9. D10 y D11 — vocabularios, representación y capacidad múltiple

### D10 — no traducir estados Core a estados Runtime

**Decisión: mantener vocabularios separados.** El resultado Core conserva, por ejemplo, `ConsumerState` (`habilitado`/`no_habilitado`) y todos los valores de sus outcomes; no traducirlo a `active/inactive/pending/deprecated` ni al `resolved: boolean` Runtime. El wire type puede tipar los valores conocidos y conservar cualquier string desconocido como opaco. Un valor desconocido nunca se interpreta como favorable.

Las reglas de representación de A5 §5.2 son la base: nombres de campo Core, enum `.value`, dataclasses anidados y tuplas como arrays; campo ausente/null se resuelve según opcionalidad del dataclass. El Host debe convertir explícitamente al dataclass, ignorando campos extra permitidos; no usar `ExecutionRequest(**json)` sin filtrar claves. `Solicitud.cuerpo` queda restringido a JSON.

Los campos Python tipados como `object` deben serializarse mediante las determinaciones concretas que realmente devuelve Core, no con un serializador genérico de objetos Python. El System Client verifica la forma de esos nodos y conserva valores/campos adicionales; una forma incompatible es `contract-error`, no una denegación Core.

No se genera un segundo contrato de negocio. La fuente normativa continúa siendo Core; las definiciones TypeScript son una proyección wire mantenida junto con pruebas de conformidad entre el serializer Host y el decoder Client.

### D11 — capacidades múltiples

`ExecutionRequest.capacidad` es singular; `RuntimeApplicationOperation.capabilities` recibe una lista. Para el primer caso Core, validar exactamente una referencia:

- cero o más de una: rechazar localmente como solicitud incompatible, antes de llamar a Core;
- una: pasar esa referencia literal, sin inferirla de `resource` ni seleccionar la primera;
- no invocar Core N veces de forma oculta. Cada llamada recorre toda la trayectoria, produce sus propias constancias y puede repetir comunicación.

El resolver múltiple de Runtime permanece en su camino actual/local. Un caso batch futuro requiere una operación System explícita con semántica de resultados parciales y aprobación de que varias trayectorias completas son aceptables; no requiere ampliar `ExecutionRequest` en esta fase.

## 10. Flujo completo y responsabilidades

```text
Consumidor L2
  -> Universal Consumer Adapter
  -> Verificador de afirmación confiable (nuevo)
  -> Consumer Runtime Entry
  -> Runtime Context Admission (local; no es Gateway Core)
  -> Runtime Dispatcher
  -> Runtime Application / Runtime Orchestrator
  -> Core Execution Adapter (nuevo; solo operación dedicada)
  -> System Core Client (HTTP+mTLS; implementación nueva)
  -> Core HTTP Host (nuevo, en repositorio Core)
  -> CoreRuntime.ejecutar() (trayectoria existente)
  -> Core HTTP Host -> Core Client -> Adapter -> Runtime -> consumidor
```

Los datos de identidad confiable se propagan como contexto interno verificado; no se insertan en el `ContextEnvelope` local suponiendo que equivale al `BuiltContext` de Core. Runtime Context Admission y Core Gateway son fronteras distintas.

<!-- mermaid-checked: every participant uses `participant Id as "Label"`, no \n in aliases/messages/notes, every alt/opt/loop closed by end, no `:` inside any alias -->
```mermaid
sequenceDiagram
    participant L2 as "L2 Consumer"
    participant UA as "Universal Adapter"
    participant Verify as "Trusted Assertion Verifier"
    participant Entry as "Consumer Runtime Entry"
    participant Admit as "Runtime Context Admission"
    participant Dispatch as "Runtime Dispatcher"
    participant App as "Runtime Application"
    participant Adapter as "Core Execution Adapter"
    participant Client as "System Core Client"
    participant Host as "Core HTTP Host"
    participant Core as "CoreRuntime"

    L2->>UA: Integration request and signed assertion
    UA->>Verify: Verify issuer audience signature and expiry
    Verify-->>UA: Trusted consumer and identity references
    UA->>Entry: Request and server verified principal
    Entry->>Admit: Runtime admission request
    Admit-->>Entry: Admitted context or rejection
    alt Runtime admission rejected
        Entry-->>UA: Runtime admission error
    else Runtime admission admitted
        Entry->>Dispatch: RuntimeExecutionRequest
        Dispatch->>App: Execute dedicated Core operation
        App->>Adapter: Intent and trusted references
        Adapter->>Client: ExecutionRequest wire representation
        Client->>Host: POST v1 execute with mTLS
        Host->>Core: CoreRuntime.ejecutar
        alt Transport or contract error
            Host-->>Client: HTTP error response
            Client-->>Adapter: Transport or contract error
        else Core returned ExecutionResult
            Core-->>Host: Full ExecutionResult
            Host-->>Client: HTTP 200 full result
            Client-->>Adapter: Validated full result
        end
        Adapter-->>App: Core result without semantic reduction
        App-->>Dispatch: Runtime result
        Dispatch-->>Entry: Request result
        Entry-->>UA: Consumer integration response
    end
```

### Responsabilidades por componente

| Componente | Responsabilidad propuesta | Estado verificado |
|---|---|---|
| Universal Consumer Adapter | Entrada universal; no confiar en IDs del payload como identidad autenticada | Existe y delega |
| Trusted Assertion Verifier | Verificar emisor y firma; entregar principal/pareja de referencias server-side | No existe; depende de issuer aprobado |
| Consumer Runtime Entry | Ejecutar admisión Runtime y crear `RuntimeExecutionRequest` | Existe |
| Runtime Context Admission | Resolver admisión/contexto local; no representar admisión Core | Port definido; implementación productiva no identificada |
| Runtime Dispatcher | Abrir scope request-scoped y despachar a Runtime Application | Existe |
| Runtime Application / Orchestrator | Añadir ruta dedicada; dejar operaciones actuales en sus puertos locales | Existen; la ruta Core no existe |
| Core Execution Adapter | Construir una `ExecutionRequest` Core a partir de intención explícita y referencias verificadas | No existe |
| System Core Client | HTTP+mTLS, timeout, codec y errores de transporte/contrato | Existe como stub; no ejecuta HTTP |
| Core HTTP Host | Autenticar System, decodificar solicitud, invocar Core, codificar resultado | No existe |
| `CoreRuntime` y módulos | Autoridad de la trayectoria y determinaciones | Existen; los registros por defecto están vacíos |

### Transiciones comprobadas

- [RuntimeUniversalAdapter.execute](../packages/universal-adapter/src/adapter/RuntimeUniversalAdapter.ts) reenvía al [ConsumerRuntimeEntryAdapter](../packages/runtime-application/src/application/ConsumerRuntimeEntryAdapter.ts).
- El Entry genera actualmente un UUID interno, llama a Admission y construye `RuntimeExecutionRequest`; el [Dispatcher](../packages/runtime-application/src/orchestration/RuntimeExecutionDispatcher.ts) abre el scope y llama a `RuntimeApplication.execute()`.
- `RuntimeApplication` delega en el [RuntimeOrchestrator](../packages/runtime-application/src/orchestration/RuntimeOrchestrator.ts), que hoy resuelve operaciones vía Bridge/servicios locales o el alias de autorización local. No llama a Core.
- [CoreClientImpl](../packages/core-client/src/client/index.ts) marca una inicialización simulada como conectada; [InternalCommunication](../packages/core-client/src/communication/interface.ts) devuelve una respuesta placeholder. No hay transporte HTTP productivo.
- El [CoreRuntime](C:/Users/darwi/punto-cero-system-core/core/integration/runtime.py) implementa la trayectoria, pero no se encontró Core HTTP Host ni endpoint HTTP en el repositorio.

## 11. Cambios futuros requeridos por repositorio

### System — sin alterar la autoridad Core

1. Añadir en la frontera de entrada un contexto de principal verificado, separado del payload público. No confiar en `consumerId`, `identityId` ni `initialContext.identityId` recibidos sin verificación.
2. Añadir el caso de uso Runtime dedicado, con `accion` y exactamente una capacidad explícitas. No modificar el significado de las seis operaciones actuales.
3. Implementar `CoreExecutionAdapter` en runtime-infrastructure; derivar `Solicitud.referencia` del UUID interno y limitar `solicitud.cuerpo` a objeto JSON.
4. Completar `packages/core-client` con la operación de ejecución HTTP, mTLS, timeout, decoder validado y errores separados; el estado `connected` solo puede declararse tras conexión real.
5. Preservar el resultado Core como wire result completo; no traducirlo a las resoluciones simplificadas actuales.
6. Agregar pruebas de conformidad del decoder, transporte con certificado, errores, timeout ambiguo y resultados Core parciales.

### Core L1 — transporte en la frontera, contratos congelados

1. Añadir un Core HTTP Host en el repositorio Core que reciba `POST /api/v1/ejecutar`, autentique mTLS, deserialice la representación acordada e invoque una instancia gobernada de `CoreRuntime`.
2. Serializar `ExecutionResult` completo con todos sus campos, valores `.value`, `null` y orden de constancias. No cambiar `ExecutionRequest`, `ExecutionResult`, `CoreRuntimeContract` ni reglas de módulos.
3. Provisionar la instancia del Host con consumidores, identidades, reglas de acción y capacidades aprobados. `CoreRuntime()` sin configuración crea registros vacíos; no puede usarse como instancia productiva de una operación autorizada.
4. Definir readiness como “runtime gobernado y credenciales S2S disponibles”, no solo proceso HTTP iniciado. El origen durable de registros no está demostrado en la implementación inspeccionada y debe identificarse antes de producción.

## 12. Riesgos residuales y bloqueos verificables

1. **Bloqueo de identidad D1/D2:** no existe issuer de confianza ni canal que entregue a System un par firmado consumidor-identidad; Core tampoco verifica la asociación. No aceptar IDs proporcionados por el consumidor como sustituto.
2. **Core sin datos gobernados:** los constructores por defecto dejan vacíos consumidores, identidades, acciones y capacidades. Un Host que invoque esa instancia responderá determinaciones desfavorables, no una autorización real.
3. **Gobierno de acción:** la configuración Core debe contener una regla explícita para la acción de prueba. Acción sin regla produce `INDETERMINATE`.
4. **No equivalencia acción-capacidad:** un resultado de acción autorizada más una capacidad resuelta no demuestra que esa capacidad autorice esa acción. La semántica actual del Core no establece ese vínculo.
5. **Notificación:** sin destinatario y gobierno de destinatarios, `comunicacion` puede ser `INVALID` o `NOT_EMITTED`; no afecta la trayectoria, pero debe preservarse.
6. **Resultado desconocido en timeout:** no hay endpoint de consulta/deduplicación en Core ni garantía de replay; System no puede resolverlo automáticamente.
7. **Compatibilidad wire:** los contratos TypeScript serán proyecciones mantenidas por System; solo fixtures y pruebas de conformidad contra el serializer Core previenen drift.
8. **Exposición de resultado:** conservar el resultado internamente no equivale a publicarlo sin filtro a consumidores L2. La política de divulgación debe ser una capa de presentación posterior, sin mutar el resultado original.

## 13. Criterios para declarar el diseño listo para implementación E2E

- [ ] Se designó un issuer de confianza y se aprobó que puede afirmar la pareja `consumer_ref`/`identity_ref`; existen casos de token válido, expirado, issuer/audience inválido y firma inválida.
- [ ] Está definido cómo se provisionan en Core los consumidores, identidades, la regla para la acción inicial y la capacidad única; la instancia del Host no arranca “lista” con registros vacíos.
- [ ] La operación System dedicada expresa la acción y capacidad explícitas y no reutiliza `resource` como `accion`.
- [ ] System y Core acuerdan endpoint v1, mTLS, reglas exactas de JSON, errores HTTP y conservación de enums/campos adicionales.
- [ ] El resultado `ExecutionResult` completo atraviesa Core Host, Core Client, Runtime y la frontera interna sin reducción a booleanos.
- [ ] Se verifican la ruta exitosa, cada detención Core, errores de validación/S2S, respuesta incompatible, indisponibilidad y timeout con resultado desconocido; no hay reintento automático.
- [ ] `destinatario=null` y comunicación no emitida/ inválida son aceptables para el primer caso, o existe un destinatario Core gobernado.

## 14. Secuencia recomendada de implementación posterior

1. Resolver el bloqueo de D1/D2: nombrar issuer, aprobar vínculo firmado y entregar a System una identidad verificada fuera del payload.
2. Acordar y provisionar un escenario controlado Core: consumidor habilitado, identidad habilitada, acción gobernada y una capacidad vigente; no inferir registros.
3. Congelar por acuerdo el perfil JSON v1 y producir fixtures Core de solicitudes y resultados completos.
4. Implementar Core HTTP Host en Core, únicamente como adaptador de transporte sobre la instancia gobernada existente; habilitar mTLS.
5. Implementar Core Client HTTP en System con timeout configurable, sin retries, validación de respuestas y errores tipados.
6. Implementar el verificador de afirmación de ingress y transportar el principal verificado a Runtime sin confiar en datos del consumidor.
7. Implementar la operación Runtime dedicada y el Core Execution Adapter; limitar v1 a una capacidad.
8. Ejecutar pruebas de conformidad y E2E. Solo después evaluar exposición pública del resultado, persistencia adicional o batch.

## 15. Veredicto

**NO LISTO.** El contrato de transporte y la distribución de responsabilidades sí tienen una resolución técnica concreta, y el Host/Client pueden construirse sin modificar los contratos de negocio de Core. Sin embargo, actualmente no existe una fuente confiable que permita a Runtime producir conjuntamente `referencia_consumidor` y `referencia_identidad`, ni Core verifica la relación entre ambas. Además, `CoreRuntime` por defecto carece de registros y reglas gobernadas. Sin issuer aprobado y datos Core provisionados, System no puede formar ni ejecutar un primer `ExecutionRequest` legítimo; no se debe habilitar el flujo de consumidores.

**A5 no se modificó.** Este documento cierra las decisiones según su numeración exacta y deja explícitos los temas transversales que la solicitud A6 asignó a números distintos.
