# Runtime Bridge Contract Alignment

## Auditoría de contratos

### Contrato origen: RuntimeRequest

Definido en `packages/runtime-contracts/typescript/models.ts` y `packages/runtime-contracts/python/models.py`. El request requiere `contract_version`, `request_id`, `consumer_id`, `consumer_type`, `identity_reference`, `capability_reference`, `action`, `payload` y `timestamp`.

### Contrato destino: BridgeRequest

Definido en `packages/runtime-bridge/src/models/bridge_request.py`. Requiere `request_id` y `execution_reference`; `contract_version` usa default `1.0.0`; `payload` usa default `{}`. Los campos consumer, identity, capability, action y timestamp son passthrough opcionales en ese modelo. `bridge_server.py` raíz, en cambio, requiere presencia explícita de `request_id`, `execution_reference` y `contract_version`, y consulta `consumer_type`/`capability_reference`.

### Campos compatibles

- `contract_version`
- `request_id`
- `payload`
- `consumer_id`, `consumer_type`, `identity_reference`, `capability_reference`, `action`, `timestamp` como passthrough del modelo Python del BridgeRequest (no forman parte del sobre mínimo de transporte).

### Campo faltante y transformación

RuntimeRequest no define `execution_reference`; BridgeRequest sí. El cliente agrega `execution_reference = request_id` como correlación estable, manteniendo el RuntimeRequest original y sus campos. No se agregan campos de negocio ni decisiones de autorización/licencia.

### Decisión

Se selecciona **Opción B: mapper RuntimeRequest → BridgeRequest en RuntimeBridgeClient**. Conserva RuntimeRequest como contrato canónico de Core y limita el cambio a la frontera de transporte. Se implementó en `packages/universal-adapter/src/transport/RuntimeBridgeClient.ts`.

## Validación del límite de alcance

- `bridge_server.py` raíz no invoca el System Runtime Gateway; el `do_POST` llama a su propio `BridgeHandler` y este contiene una condición específica de `consumer_type == business` y prefijo `business.`. Esa condición es lógica vertical/permiso dentro del bridge y no sirve como evidencia de una ejecución neutral del Core.
- El `HTTPTransport` del paquete modela un BridgeRequest mínimo y devuelve un BridgeResponse, mientras RuntimeBridgeClient tipa la respuesta como RuntimeResponse. La respuesta BridgeResponse no contiene las determinaciones Runtime de identidad, contexto, autorización o capacidad.
- UniversalAdapter instancia un `DefaultConsumerRegistry` vacío y `initialize()` solo marca una bandera. No invoca `registerInitialConsumers`. Además, `executeCapability()` pasa identidad vacía a AuthorizationEngine, que deniega requests sin identidad.
- UniversalAdapter no invoca LicensingEngine. La clase LicensingEngine está en Consumer Registry, pero no hay servicio Core de ejecución que orqueste autorización, licencia y runtime en la ruta consultada.
- `packages/system-runtime` define CoreRuntime/Gateway en Python con contratos propios; el servidor raíz no lo carga ni lo conecta. Su trayectoria tampoco integra el LicensingEngine TypeScript.

## Estado de ejecución

El health observado respondió HTTP 200 con `{"status": "ok", "version": "1.0.0"}`. Los POST previos devolvieron `Empty reply from server`, HTTP `000`; no se obtuvo `success: true`. El proceso activo es `python bridge_server.py` (PID 18004) y no se reinició. La modificación de RuntimeBridgeClient en disco no altera el código ya cargado por el proceso Python.

Por estos hechos no se ejecutó ni se puede acreditar el flujo completo Authorization ALLOW + Licensing ALLOW + Runtime SUCCESS. La certificación no debe cambiar: runtime permanece pendiente. El alineamiento de transporte por sí solo no es certificación E2E.

## Ubicación correcta de Licensing

Licensing debe evaluarse en un orquestador/pipeline propiedad del Core antes de despachar al runtime, al mismo nivel de gobierno que autorización. No debe implementarse dentro de UniversalAdapter ni dentro del Runtime Bridge. El repositorio inspeccionado no tiene actualmente ese punto de orquestación común entre los motores TypeScript y el System Runtime Python; conectarlo requeriría una decisión de integración Core que excede el cambio de transporte autorizado.

## Ejecución directa corregida y evidencia posterior

La causa observada de los `Empty reply` anteriores quedó confirmada en `bridge.log`: el handler lanzó `json.decoder.JSONDecodeError: Expecting property name enclosed in double quotes: line 1 column 2 (char 1)` desde `bridge_server.py:40`, porque los comandos curl usados antes no conservaron las comillas JSON en el cuerpo enviado. No fue una excepción del contrato ni del BridgeRequest. El servidor raíz no captura ese error, por lo que cerró la conexión sin respuesta.

Con el mismo request serializado como JSON UTF-8 válido mediante `ConvertTo-Json` y enviado usando `System.Net.WebRequest`, el POST directo respondió:

- HTTP: `200`
- Duración medida: `2433.5583 ms`
- Request:

```json
{"timestamp":"2026-01-01T00:00:00Z","request_id":"business-test-001","payload":{"test":true},"execution_reference":"business-runtime-test","consumer_id":"puntocero-business","contract_version":"1.0.0","capability_reference":"business.sales.view","consumer_type":"business"}
```

- Response exacta:

```json
{"contract_version": "1.0.0", "execution_id": "business-test-001", "success": true, "execution_state": "success", "error": null, "consumer_type": "business", "capability": "business.sales.view", "execution_reference": "business-runtime-test"}
```

Después del POST, health respondió HTTP 200 con `{"status": "ok", "version": "1.0.0"}` y el proceso PID 18004 continuó activo.

Esto acredita únicamente un **Bridge test directo**. El handler raíz determina `success` usando una condición de negocio (`consumer_type == business` y capability con prefijo `business.`), no mediante el System Runtime Gateway. No acredita AuthorizationEngine ni LicensingEngine. La ejecución de UniversalAdapter tampoco quedó demostrada: su registry nace vacío, su inicialización no registra consumidores, su identidad pasada a AuthorizationEngine es vacía, y la ruta no invoca LicensingEngine. La respuesta directa no es evidencia de Full Core execution ni habilita Certification PASS.
