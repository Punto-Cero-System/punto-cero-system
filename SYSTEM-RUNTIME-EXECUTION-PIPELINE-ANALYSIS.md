# System Runtime Execution Pipeline Analysis

## Estado

La ejecución E2E solicitada no puede acreditarse con los registros y servicios que existen actualmente en el repositorio. No se implementó un pipeline que pudiera emitir resultados ficticios o que asumiera identidad, contexto o licencia. No se modificó la certificación.

## 1. ¿Dónde nace una solicitud Business real?

No se encontró una ruta de aplicación que origine una solicitud Business ni una invocación de `new UniversalAdapter()` / `executeCapability()` desde `apps/` o desde un composition root del Core. `AdapterRequest` está definido en `packages/universal-adapter/src/models/AdapterModels.ts`; el Adapter expone `executeCapability`, pero en el código consultado no existe el punto de entrada de aplicación que le entregue una petición ya autenticada.

El único request reproducido anteriormente fue un POST manual al servidor raíz. Ese POST probó el handler del bridge, no el origen Business ni el pipeline de Core.

## 2. ¿Quién resuelve identity, workspace y context?

No se encontró un proveedor conectado de identidad o workspace en la ruta TypeScript del UniversalAdapter. `AdapterRuntimeMapper.toRuntimeRequest()` asigna `identity_reference` desde `consumerId`, lo que no demuestra una resolución de identidad. `UniversalAdapter.validateContext()` únicamente comprueba que `contextId` sea una cadena no vacía.

`packages/context-engine/src/resolver/index.ts` solo declara una interfaz y un `DefaultResolver` de demostración con valores literales `default` para identidad, organización, workspace y licencia. Esos valores no son datos reales y no deben usarse para esta certificación.

El `CoreRuntime` Python tiene `IdentityRuntime`, `ContextRuntime` y Gateway propios; sus registros nacen vacíos y requieren declaraciones explícitas. No se encontró un composition root que los inicialice con referencias reales de esta solicitud.

## 3. ¿Quién valida Authorization?

`packages/universal-adapter/src/adapter.ts` construye `AuthorizationEngine` con un `DefaultConsumerRegistry` privado. El registry empieza vacío y `initialize()` solo marca `initialized = true`. Existe `registerInitialConsumers()` en `packages/consumer-registry/src/bootstrap/initial-consumers.ts`, pero no hay una llamada desde un composition root.

Además, `executeCapability()` pasa `{}` como identidad a `AuthorizationEngine`; ese motor deniega identidad vacía. Por tanto, la ruta actual no llega a autorización ALLOW ni al runtime dispatch.

El `AuthorizationRuntime` de `packages/system-runtime` es otra implementación en Python, con reglas gobernadas propias y sin conexión demostrada a la clase TypeScript `AuthorizationEngine`.

## 4. ¿Quién valida Licensing?

`LicensingEngine` vive en `packages/consumer-registry/src/licensing/LicensingEngine.ts`, mantiene un mapa local y requiere que un propietario registre planes mediante `setLicense()`. No se encontró ninguna invocación productiva a `setLicense()` ni una licencia asignada por provisioning para `puntocero-business`.

UniversalAdapter no invoca `LicensingEngine`. El CoreRuntime Python tampoco tiene una etapa de Licensing y no consume esa clase TypeScript.

## 5. ¿Quién llama a RuntimeBridgeClient?

`UniversalAdapter.executeCapability()` invoca `RuntimeBridgeClient` después de validación de consumer, contexto y autorización. El cliente envía el `RuntimeRequest` con el `execution_reference` agregado en la frontera de transporte. Ese cambio alinea el request del cliente con el campo requerido por el BridgeRequest, pero no resuelve identidad, licensing ni ejecución del Gateway.

`bridge_server.py` raíz invoca un `BridgeHandler` propio y contiene una condición específica de Business sobre `consumer_type` y el prefijo de capability. No invoca `packages/system-runtime` ni `CoreRuntime`; por eso su respuesta positiva directa no acredita el Gateway y el servidor no es neutral en su implementación actual.

## 6. ¿Cuál es la capa correcta para unir los motores?

La orquestación corresponde a una composición de Core anterior al despacho Runtime, fuera de UniversalAdapter y fuera de Runtime Bridge. Hay dos superficies actuales, separadas por lenguaje y responsabilidad:

- `packages/system-runtime/src/system_runtime/integration/runtime.py`: trayectoria Core Python que inicia en Gateway y coordina Consumer Registry, Identity, Context, Authorization y Capability; no integra LicensingEngine.
- `packages/consumer-registry/src`: motores TypeScript de autorización/licensing y registro; no contiene un pipeline de ejecución que invoque System Runtime Gateway.

Crear solo una clase TypeScript `CoreExecutionPipeline` no conectaría el Gateway Python. Añadir Licensing al `CoreRuntime` Python requeriría una nueva implementación o frontera de servicio para el motor TypeScript, lo cual duplicaría o movería lógica. Además, sin proveedor de identidad/contexto y sin plan provisionado, cualquier `ALLOW` sería inventado. Por tanto, no se creó un coordinador parcial que aparentara satisfacer el flujo completo.

## Punto de integración recomendado

El propietario de la aplicación debe proporcionar un composition root de Core que:

1. reciba una solicitud procedente de un origen autenticado;
2. resuelva identidad y workspace mediante sus proveedores reales;
3. use el registro/bootstrap gobernado para resolver el consumer;
4. ejecute AuthorizationEngine y LicensingEngine existentes sin duplicarlos;
5. solo tras ambos ALLOW, despache por RuntimeBridgeClient hacia un endpoint que invoque el Gateway/CoreRuntime;
6. retenga las determinaciones originales en la respuesta y evidencia.

Para completar esa integración se necesita una decisión de frontera entre el pipeline TypeScript (Consumer Registry/Auth/Licensing) y el `CoreRuntime` Python, además de los proveedores reales de identidad/workspace y el provisioning de licencia. El repositorio actual no contiene esas fuentes ni un composition root.

## Resultado de certificación

No se ejecutó una solicitud originada en UniversalAdapter con evidencia conjunta de Authorization ALLOW + Licensing ALLOW + System Runtime Gateway SUCCESS. Se mantiene `runtime: PENDING`; no marcar como CERTIFIED ni cambiar la certificación.

No se modificaron Legal, Medical, One ni System AI. No se hicieron commits ni pushes.
