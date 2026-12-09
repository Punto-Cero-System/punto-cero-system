# Certificacion: transporte de contexto no confiable

## Alcance y modelo de confianza

El consumidor puede solicitar; las Authorities configuradas deciden. Los datos
del consumidor no son evidencia por ajustarse a un tipo o pasar validacion de
forma. En el flujo oficial, la evidencia se solicita al provider configurado
y las resoluciones se obtienen de las Authorities. El provider oficial actual
devuelve `unavailable`; evidencia y Authorities positivas en esta certificacion
son dobles, no comprobaciones de identidad o permisos reales.

```text
HTTP -> Consumer Context (no confiable) -> Universal Adapter -> Consumer Entry
     -> Evidence Provider -> Authorities -> Capability Binding (Core)
     -> Admission -> Runtime
```

La entrada HTTP no transporta actualmente todo el contexto indicado en este
diagrama: reemplaza `initialContext` por `{}`. El diagrama expresa la frontera
de confianza, no una funcionalidad de preservacion HTTP ya implementada.

## Campos y transformaciones

| Origen y formato | Clase / confianza | Tratamiento actual |
|---|---|---|
| JSON HTTP `requestId`, `consumerId`, `principalReference`, `credentialReference`; opcionales `identityReference`, `contextReference` | Identificadores y referencias no confiables | Validados por forma y enviados a Entry. `requestId` se pasa al provider; referencias pueden seleccionar solicitudes a Authorities. `consumerId` declarado no sustituye al principal resuelto. |
| `integrationMetadata`: `integrationVersion`, `source`, `correlationReference` | Metadata descriptiva no confiable | Se valida por forma y se conserva. La politica oficial no la usa para decidir; una dependencia inyectada arbitraria podria comportarse de otro modo. |
| `initialContext`: `identityId`, `tenantId`, `workspaceId`, `licenseId`, `requestedCapabilityIds`, `metadata` | Datos y referencias no confiables | HTTP valida la forma y luego reemplaza el objeto por `{}`; el codigo no explica por que. En una llamada directa al adapter/Entry, licencia, workspace y capabilities pueden seleccionar solicitudes a Authorities; el objeto original puede aparecer como eco en la respuesta. |
| `operation.kind`, `requestId`, `timestamp`, `payload` y `consumerId` opcional | Comando, metadata y referencias no confiables | HTTP acepta solo `core-execution`, reconstruye el envelope y reemplaza el consumerId de operacion por el declarado en el nivel superior; conserva el payload. Entry vuelve a vincular el consumidor al principal resuelto y fija `referencia_identidad` a null para Core. El resto del payload sigue siendo datos de consumidor. |
| `ContextEnvelope.systemContext`, `capabilityContext` opcional | Tipo de transporte; confianza depende de quien lo construye | `AdmissionService` usa una fabrica inyectada despues de permitir; no garantiza que el envelope proyecte las resoluciones. `ContextTransformer` devuelve el mismo objeto sin validarlo. |
| `RuntimeRequest.requestId`, `consumerId`, `timestamp`, `payload` | Envelope descriptivo y comando; no evidencia | Usado por Runtime. El tipo no autentica ni valida el origen. |
| Core Evidence y resoluciones de Authorities | Evidencia y resultados suministrados por dependencias confiables | Entrada a las etapas y a la politica oficial; no se aceptan como campos del envelope HTTP. Su validacion real y correspondencia con referencias aun no estan certificadas. |

La politica oficial de Admission no trata como resoluciones los valores
declarados por el consumidor, incluidos identidad, scopes/capabilities,
workspace, licencia y marcadores dentro de metadata o payload. El payload se
transporta hacia Core y esta certificacion no valida su interpretacion alli.
La estructura de nivel superior,
metadata de integracion y contexto inicial se valida con claves permitidas;
la metadata interna y el payload no son una prueba de autoridad.

## Fronteras Authority y Admission

`AuthorityExecutionContext` deriva referencias solicitadas del contexto
inicial o, segun el tipo de operacion, del payload. El provider se consulta
antes de Authorities; las etapas reciben las referencias necesarias y
evidencia correspondiente, y producen resoluciones separadas.

En la implementacion oficial auditada, `AdmissionService` entrega a la
politica el consumerId vinculado, el principal verificado y el
`RuntimeAuthorizationContext` proyectado por `RuntimeContextAssemblyService`.
No usa directamente metadata ni contexto inicial como resolucion. Entry pasa
un contexto inicial vacio a Admission. La politica verifica presencia y
estados de esas resoluciones; no demuestra por si sola la correspondencia
entre todas las referencias pedidas y lo resuelto.

## Pruebas y limites

Las pruebas en
[runtime-untrusted-context-certification.test.cjs](../../apps/system-runtime/test/runtime-untrusted-context-certification.test.cjs)
ejercitan HTTP local con Core Client simulado sin conexion:

1. Identidad HTTP falsificada llega como referencia a una Authority simulada
   que la rechaza; no llega a Admission ni a Core.
2. Capability HTTP falsificada no ejecuta Core.
3. Workspace HTTP falsificado no produce workspace autorizado.
4. Referencias en una solicitud directa al Universal Adapter llegan a
   Authorities simuladas como entradas, junto a evidencia simulada; sus
   resoluciones son objetos separados.
5. Provider unavailable detiene el flujo antes de Authorities.

En los casos HTTP 2 y 3 se detiene antes de la Authority correspondiente por
falta de licencia tras descartar `initialContext`; no prueban que esas
Authorities validen o rechacen referencias falsificadas en un futuro transporte
completo. La prueba positiva directa no certifica que HTTP preserve contexto
ni valida Authorities reales. Otras pruebas del adapter verifican el flujo
completo simulado.

## Antes de produccion

- Disenar y autorizar preservacion de referencias HTTP como datos no confiables,
  manteniendolas separadas de resoluciones y contexto admitido; probar el
  transporte completo con dobles antes de cambiar comportamiento.
- Definir como las Authorities/fuente real vincularan referencias y evidencia;
  no crear validadores ficticios en Runtime.
- Resolver la procedencia del `ContextEnvelope` y limitar rutas directas a
  Entry, Bridge y Core Client. La inyeccion privilegiada no es un sandbox.
- No habilitar integracion real hasta disponer de evidencia, Authority y
  controles de acceso verificables.

Ver [auditoria detallada](./CONTEXT-PRESERVATION-ENTRY-AUDIT.md).
