# Certificación del composition root de Runtime L2

## Estado anterior

`apps/system-runtime/src/main.ts` contenía la composición inline:

- configuración Core;
- Core Client;
- Core Execution Adapter;
- Admission;
- Runtime Application;
- Universal Adapter;
- lifecycle HTTP.

El entrypoint HTTP era capaz de compilar y responder health, pero `/runtime/execute` no podía distinguir una composición válida de una composición incompleta mediante una frontera explícita.

## Cambio realizado

Se creó `apps/system-runtime/src/runtime-composition.ts` como único composition root interno.

Responsabilidades:

- leer la configuración Core externa;
- crear `CoreClientImpl`;
- crear `CoreExecutionAdapter`;
- construir `Runtime Application`;
- construir `ConsumerRuntimeEntryAdapter`;
- construir `RuntimeUniversalAdapter`;
- mantener shutdown de Core Client y Universal Adapter;
- publicar gates explícitos de producción.

`apps/system-runtime/src/main.ts` quedó reducido a HTTP y lifecycle:

- health live;
- health ready;
- `/runtime/execute`;
- startup;
- SIGTERM/SIGINT;
- cierre del listener y composición.

No se creó ningún adapter, gateway o Runtime paralelo.

No se modificaron:

- Core L1;
- contratos congelados;
- Universal Adapter interno;
- Runtime Bridge interno;
- interfaces públicas.

## Componentes reutilizados

| Componente | Uso |
|---|---|
| `createRuntimeConsumerEntry` | Construye Entry, Dispatcher y Runtime Application |
| `createRuntimeApplication` | Construye Bridge, Services y Orchestrator |
| `RuntimeUniversalAdapter` | Única fachada de integración consumidora |
| `CoreExecutionAdapter` | Único puente Runtime hacia Core |
| `CoreClientImpl` | Comunicación configurada hacia Core |
| `RuntimeBridge` | Acceso a los Runtime Services |
| `RuntimeContextAdmissionPort` | Admission mínima para contexto HTTP |

## Flujo confirmado

```text
HTTP POST /runtime/execute
  -> validación JSON mínima
  -> RuntimeUniversalAdapter
  -> ConsumerRuntimeEntryAdapter
  -> RuntimeApplication
  -> RuntimeOrchestrator
  -> RuntimeBridge
  -> CoreExecutionAdapter
  -> CoreClientImpl
  -> Core L1
```

El handler HTTP no llama a `CoreClientImpl` directamente.

Una composición no preparada no pasa el gate y responde `503`.

## Resultado de POST /runtime/execute

Con composición no preparada:

- estado HTTP: `503`;
- estado: `composition_not_ready`;
- respuesta incluye los gates pendientes.

Con composición preparada en el futuro:

- la solicitud pasa al Universal Adapter;
- el Universal Adapter delega al Consumer Runtime Entry;
- Runtime Application ejecuta la operación;
- el resultado se devuelve sin transformación semántica.

Actualmente no se declara ejecución operativa de producción porque faltan los gates externos.

## Gates pendientes

El composition root expone estos gates:

- `consumerRegistry`;
- `workspaceAdmission`;
- `capabilityValidation`;
- `licenseValidation`;
- `authorization`;
- `trust`;
- `coreEndpoint`.

Estado actual:

- `coreEndpoint` depende de configuración externa válida;
- los gates de governance permanecen falsos;
- `trust` permanece falso;
- `ready` siempre permanece falso hasta cerrar esos gates.

Esto evita una certificación falsa de producción.

## Archivos modificados

- `apps/system-runtime/src/runtime-composition.ts`
- `apps/system-runtime/src/main.ts`
- `apps/system-runtime/test/certification.test.cjs`
- `docs/runtime/RUNTIME-L2-COMPOSITION-CERTIFICATION.md`

## Tests ejecutados

| Comando | Resultado |
|---|---|
| `pnpm --filter punto-cero-system-runtime build` | PASS |
| `pnpm --filter punto-cero-system-runtime test` | PASS, 3 tests |
| `pnpm --filter punto-cero-runtime-application test` | PASS, 7 tests |
| `pnpm --filter punto-cero-universal-adapter test` | PASS, 2 tests |
| `pnpm --filter punto-cero-core-client test` | PASS, 21 tests |

Las pruebas de System Runtime validan:

- inicialización sin configuración no produce readiness falso;
- liveness responde;
- readiness responde `503` con gates;
- ejecución responde `503 composition_not_ready`;
- ejecución HTTP alcanza `RuntimeUniversalAdapter` y `CoreClientImpl` con Core loopback válido;
- shutdown.

## Bloqueadores restantes

Para staging y producción aún faltan:

- Consumer Registry gobernado;
- Admission de workspace;
- validación de capability;
- validación de license;
- autorización gobernada;
- trust/OIDC/JWKS;
- mTLS o mecanismo aprobado de identidad de servicio;
- endpoint Core productivo seguro;
- vínculo gobernado identidad-consumidor;
- pruebas HTTP extremo a extremo con Core staging.

## Límites de esta certificación

Esta certificación valida la frontera interna y el composition root.

No certifica:

- autenticación;
- autorización real;
- readiness productivo;
- Core staging;
- transporte Core seguro;
- despliegue;
- Docker productivo.
