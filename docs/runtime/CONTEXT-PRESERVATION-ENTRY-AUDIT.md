# Auditoria: preservacion de contexto y autoridad de Entry

## Alcance

La ruta observada usa Universal Adapter, Consumer Entry, Evidence Provider,
Authorities, Capability Binding para Core, Admission y Runtime. La evidencia
y Authorities del flujo positivo de pruebas son simuladas; la composicion
oficial usa un provider unavailable. No se certifica una integracion Core real
ni una barrera contra codigo privilegiado que configure dependencias propias.

## Datos de entrada y efecto actual

Todo dato enviado por el consumidor es **no confiable**, incluso cuando sirve
como referencia. Ningun campo del envelope es evidencia de autoridad.

| Campo | Clasificacion y recorrido |
|---|---|
| `requestId` | Identificador informativo no confiable; se envia al provider y a Authorities. Podria seleccionar evidencia en una implementacion futura y debe tratarse como referencia, no identidad. |
| `consumerId` | Referencia no confiable; la operacion despachada se vincula al `consumerId` del principal resuelto por Authority, no al declarado. |
| `credentialReference`, `principalReference` | Referencias no confiables usadas por Consumer Trust y Session; no equivalen a credencial o sesion verificada. |
| `identityReference` | Referencia no confiable pasada a Identity; si falta se usa la referencia de la sesion resuelta. No es identidad verificada. |
| `contextReference` | Referencia no confiable conservada en el contexto de orquestacion; no se pasa a las Authorities actuales ni determina la politica de Admission oficial. |
| `integrationMetadata.integrationVersion`, `source`, `correlationReference` | Metadata informativa no confiable; se valida su forma, se conserva en el contexto de orquestacion y se pasa a Admission. Las Authorities y la politica oficiales actuales no la usan para decidir. Un Admission u orquestador inyectado es codigo confiable y podria comportarse de otro modo. |
| `initialContext.identityId`, `tenantId` | Referencias no confiables validadas por forma; la orquestacion actual no las utiliza para resolver identidad o tenant. |
| `initialContext.licenseId`, `workspaceId`, `requestedCapabilityIds` | Referencias no confiables que seleccionan entradas para las Authorities; pueden afectar el resultado. Tienen prioridad sobre las referencias equivalentes de la operacion cuando corresponda. No son resultados verificados. |
| `initialContext.metadata` | Objeto informativo no confiable validado solo como objeto; no se usa en las Authorities ni en la politica oficial actual. |
| `operation.kind`, request ID, timestamp y `payload` | Comando y referencias no confiables. El tipo selecciona la ruta; payload puede seleccionar referencias y `capacidad` participa en Binding. En Core, Entry reemplaza `referencia_consumidor` y fija `referencia_identidad` a null, pero el resto del payload llega al cliente Core simulado; no debe interpretarse como evidencia Runtime. `authorization` se bloquea desde Entry. |
| Evidencia del provider | Proveniente exclusivamente del provider configurado en el flujo oficial; el adapter la transporta a las etapas correspondientes. Su origen confiable y validacion real aun no estan implementados. |

El validator comprueba estructura, no autenticidad. La respuesta de Entry
incluye el `initialContext` recibido como eco; no es un contexto autorizado.

## Propagacion de contexto

1. Universal Adapter delega la solicitud a Entry sin transformarla.
2. Entry deriva referencias para Authorities de `initialContext` y, segun el
   tipo, del payload. El orquestador exige evidencia del provider antes de las
   etapas. Las referencias del consumidor se entregan a Authorities junto
   con evidencia; su validez y correspondencia no se prueban solo por estar
   presentes.
3. Las resoluciones devueltas por Authorities, no el objeto inicial ni su
   metadata, se proyectan a `RuntimeAuthorizationContext` para la politica
   oficial de Admission. Entry pasa `initialContext: {}` a Admission.
4. `AdmissionService` genera un `ContextEnvelope` usando una fabrica inyectada
   despues de permitir la solicitud; no copia automaticamente el contexto
   inicial ni garantiza que su contenido sea una proyeccion de las
   resoluciones. Dispatcher propaga ese envelope mediante el carrier.
5. `RuntimeRequest` contiene requestId, consumerId opcional, timestamp y
   payload. `ContextEnvelope` contiene systemContext y capabilityContext
   opcional. `ContextTransformer` devuelve el mismo envelope sin copiarlo,
   filtrarlo ni validar su procedencia. No constituye una barrera de confianza.

La politica oficial ensambla solo las resoluciones, pero las comprobaciones
actuales no demuestran por si solas que cada resultado corresponde a la
referencia solicitada. En particular, el contrato de prueba usa Authorities
simuladas que responden datos fijos: aceptar una referencia falsificada en
esas condiciones **no prueba** una validacion real. La correspondencia debe
ser responsabilidad de la autoridad/fuente confiable futura; no introducir
validadores ficticios en Runtime.

## Entrada HTTP

`handleExecuteQuery` valida la forma del body y construye una nueva solicitud
con `initialContext: {}`. El codigo no explica el motivo de esta asignacion;
no se puede concluir por que se eligio. Para operaciones Core se pierde la
licencia y el workspace solicitados; la capability puede derivarse de
`payload.capacidad`. Con el provider actual el flujo se detiene antes de
resolver esas referencias.

Diseno futuro propuesto, no implementado: preservar el contexto validado como
datos no confiables en el envelope de Entry; extraer solo referencias para las
Authorities, que deberan vincularlas a evidencia y devolver resoluciones.
No mezclar el objeto original con `RuntimeAuthorizationContext` ni el
`ContextEnvelope` admitido; mantener el eco claramente separado. Requiere
pruebas HTTP con dobles y autorizacion antes de cambiar comportamiento.

## Matriz de rutas

| Ruta | Exposicion / uso | Proteccion actual | Bypass o limite | Recomendacion futura |
|---|---|---|---|---|
| Universal Adapter | Publica; entrada prevista | Delega a Entry configurado | Puede omitirse con acceso directo a Entry; Entry inyectado puede sustituirse | Delimitar composicion y acceso sin romper contratos. |
| Consumer Entry | Publica; frontera interna | Pipeline oficial; helpers sin envelope fallan cerrados | Invocable sin Universal Adapter; dependencias y orquestador pueden sustituirse por codigo privilegiado | Restringir acceso y mantener pipeline obligatorio. |
| RuntimeApplication | Publica; interna | Requiere senal admitida | Una composicion o codigo privilegiado no constituye sandbox | Mantener senal y reducir superficie mediante diseno compatible. |
| RuntimeOrchestrator | Publica; interna | Requiere senal admitida | Codigo privilegiado puede controlar componentes o dependencias | Mantener senal y restringir acceso por composicion. |
| RuntimeBridge | Publica; consulta interna | No verifica Admission directamente | Consultas directas con servicios inyectados; no ejecuta Core por su API | No exponer como gateway; proteger distribucion/acceso. |
| CoreExecutionAdapter | Publica; infraestructura interna | Con verificador oficial consume senal Core de uso unico; sin verificador rechaza | Composicion privilegiada puede inyectar otro verificador | Mantener verificador oficial y limitar configuracion privilegiada. |
| Core Client | Publica; infraestructura interna | Fuera de la senal Runtime | Puede invocarse directamente desde codigo con acceso | Definir aislamiento/acceso a cliente antes de integracion real. |

## Evidencia y limites de las pruebas

La certificacion comprueba la proyeccion de resoluciones simuladas frente a
metadata/contexto falsos, evidencia unavailable, invariancia ante cambios de
metadata informativa y la ruta simulada. Tambien documenta la consulta directa
de Bridge sin Admission. No certifica que las Authorities reales validen
referencias, ni el comportamiento de implementaciones inyectadas arbitrarias,
ni la inmutabilidad de objetos del consumidor durante llamadas asincronas.

Ver [contrato de integracion](./UNIVERSAL-ADAPTER-INTEGRATION-CONTRACT.md) y
[certificacion previa](./UNIVERSAL-ADAPTER-BRIDGE-CERTIFICATION.md).
