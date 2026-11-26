# Runtime Bridge Debug Analysis

## Estado de ejecución observado

- Python: `Python 3.11.9` (confirmación previa en esta sesión).
- Health: `GET http://localhost:8000/runtime/v1/health` respondió HTTP 200 con `{"status": "ok", "version": "1.0.0"}` en la última comprobación.
- POST con el payload corregido: `curl` reportó `Empty reply from server`, HTTP `000`, tiempo `0.212919` segundos. No se recibió cuerpo HTTP.
- No se obtuvo traceback de Python en la sesión activa; por tanto, no hay una excepción exacta confirmada.

## Contrato BridgeRequest

Fuente: `packages/runtime-bridge/src/models/bridge_request.py`.

- Obligatorios: `request_id` (cadena no vacía) y `execution_reference` (cadena no vacía).
- `contract_version` tiene default `1.0.0`.
- `payload` tiene default `{}`.
- Passthrough opcionales: `consumer_id`, `consumer_type`, `identity_reference`, `capability_reference`, `action`, `timestamp`.

El `BridgeResponse` del modelo requiere `execution_reference` y `execution_state`; `contract_version` default `1.0.0`, `success` default `false`, y `error` opcional.

## Request enviado anteriormente

El primer payload contenía `request_id`, `consumer_id`, `consumer_type`, `capability_reference`, `payload` y `timestamp`. Omitía `execution_reference` y `contract_version`.

## Request corregido enviado

```json
{
  "request_id": "business-test-001",
  "execution_reference": "business-runtime-test",
  "contract_version": "1.0.0",
  "consumer_id": "puntocero-business",
  "consumer_type": "business",
  "capability_reference": "business.sales.view",
  "payload": {"test": true},
  "timestamp": "2026-01-01T00:00:00Z"
}
```

Este request contiene los campos requeridos por `BridgeRequest` y los datos solicitados para Business. Como `BridgeRequest` es distinto del contrato `RuntimeRequest`, no incluye `identity_reference` ni `action`, que no son requeridos por el modelo del bridge.

## Comparación con RuntimeRequest

`packages/runtime-contracts/python/models.py`, `packages/runtime-contracts/typescript/models.ts` y `packages/runtime-contracts/schemas/runtime-request.schema.json` definen como obligatorios `contract_version`, `request_id`, `consumer_id`, `consumer_type`, `identity_reference`, `capability_reference`, `action`, `payload` y `timestamp`. El BridgeRequest es un sobre de transporte más pequeño; sus campos passthrough son opcionales en el modelo Python del bridge.

## Implementación HTTP del paquete frente al servidor raíz

`packages/runtime-bridge/src/transports/http.py` verifica la ruta `/runtime/v1/execute`, valida JSON/versión y campos BridgeRequest, y serializa una respuesta con `execution_reference`. En cambio, `bridge_server.py` implementa su propio `BaseHTTPRequestHandler`: en `do_POST` no comprueba la ruta ni valida con los modelos Pydantic; `BridgeHandler` exige presencia de `request_id`, `execution_reference` y `contract_version`; su validación de permiso solo comprueba `consumer_type == "business"` y que `capability_reference` contenga `business.`. La respuesta raíz usa `execution_id` y añade campos `consumer_type` y `capability`, por lo que no coincide con `BridgeResponse` del paquete, que exige `execution_reference` y `execution_state`.

## Causa raíz probable

Hay dos problemas confirmados en la configuración actual:

1. El primer request no cumplía el handler raíz, pues omitía `execution_reference` y `contract_version`.
2. El servidor raíz no es el `HTTPTransport` del paquete y no implementa la misma validación ni el mismo esquema de respuesta. El request corregido aun así recibió una conexión cerrada sin respuesta HTTP; el motivo de ese cierre no puede determinarse con la evidencia disponible porque no hay excepción/traceback del proceso.

No se marca Authorization ni Licensing como ejecutados por estas solicitudes HTTP directas. Tampoco se considera completada la ejecución Runtime; `success: true` no fue recibido.

## Hallazgos adicionales del flujo Universal Adapter

`packages/universal-adapter/src/transport/RuntimeBridgeClient.ts` serializa directamente el `RuntimeRequest` recibido. El mapper `packages/universal-adapter/src/transport/AdapterRuntimeMapper.ts` construye los campos del contrato RuntimeRequest (`contract_version`, `request_id`, consumer, identidad, capability, action, payload y timestamp), pero no `execution_reference`. En contraste, el `bridge_server.py` raíz rechaza cualquier request sin `execution_reference`. Por tanto, el request que produce Universal Adapter no satisface el campo requerido por el servidor raíz.

El endpoint HTTP oficial dentro de `packages/runtime-bridge/src/transports/http.py` también traduce el body a un `BridgeRequest` y solo pasa `contract_version`, `request_id`, `execution_reference` y `payload` a `bridge.execute`; no ejecuta el `RuntimeRequest` completo del Core. La integración entre ambos contratos necesita un mapeo que no está demostrado en esta ruta de ejecución.

En `packages/universal-adapter/src/adapter.ts`, la ruta de `executeCapability` valida consumer, contexto y llama a `AuthorizationEngine`; luego invoca `RuntimeBridgeClient`. No hay invocación de `LicensingEngine` en el archivo ni evidencia observada de Licensing durante el POST. En consecuencia, una respuesta positiva del handler raíz por sí sola no probaría el flujo completo pedido.

## Identificación del proceso

La escucha de `0.0.0.0:8000` pertenece al PID `18004`, proceso `python` ejecutado desde `C:\Users\darwi\AppData\Local\Programs\Python\Python311\python.exe` con línea de comando `python bridge_server.py`. El proceso continuaba activo tras los POST fallidos. No se observó traceback de consola.
