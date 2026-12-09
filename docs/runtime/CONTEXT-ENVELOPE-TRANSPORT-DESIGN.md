# Diseno: transporte de contexto no confiable

## Alcance

Este es un diseno y una certificacion con dobles, no un contrato nuevo
implementado. No se modifican interfaces publicas ni se habilita el transporte
HTTP del contexto inicial. El envelope de entrada propuesto reutiliza la forma
existente de `ConsumerIntegrationRequest`; no es el `ContextEnvelope`
posterior a Admission.

## Modelo de confianza

| Clase | Origen | Significado |
|---|---|---|
| Entrada no confiable | Consumidor o HTTP | Identificadores declarados, referencias solicitadas, metadata, correlacion y comando. Sirven para formular una solicitud; no demuestran identidad, licencia, capability ni workspace. |
| Evidencia | Provider configurado | Solo su procedencia y verificacion por la futura fuente confiable pueden darle valor probatorio. El provider oficial actual devuelve unavailable; un tipo `unknown` no certifica evidencia. |
| Resoluciones | Authorities configuradas | Resultados separados de las referencias. Su validez real y su vinculacion con evidencia y solicitud dependen de la futura integracion confiable. |
| Decision y contexto admitido | Admission y composicion confiables | Admission evalua principal y resoluciones. El `ContextEnvelope` actual procede de una fabrica inyectada y no garantiza por tipo que sea una proyeccion de aquellas resoluciones. |

El consumidor solicita, el provider aporta evidencia, las Authorities
resuelven y Admission decide. Las pruebas no certifican autenticacion real ni
proteccion contra dependencias arbitrarias o codigo privilegiado.

## Envelope de entrada propuesto

La siguiente forma es **conceptual y compatible con el envelope existente**;
no representa una nueva interfaz ni una garantia de que HTTP ya la preserve.

```text
ConsumerIntegrationRequest {
  requestId, consumerId, principalReference, credentialReference,
  identityReference?, contextReference?,
  integrationMetadata: { integrationVersion, source?, correlationReference? },
  initialContext: {
    identityId?, tenantId?, workspaceId?, licenseId?,
    requestedCapabilityIds?, metadata?
  },
  operation: RuntimeApplicationOperation
}
```

Los valores descriptivos y todas las referencias son no confiables, incluidos
los nombres de consumer, identidad, workspace, licencia y capability. Los
campos permitidos solo describen una solicitud: ninguno aprueba identidad,
habilita capability, crea workspace, activa licencia ni autoriza Core.
`metadata` y `payload` pueden contener datos arbitrarios y nunca deben
convertirse en resoluciones, evidencia o decision de Admission. El payload
puede enviarse a Core despues de Admission; su interpretacion por Core esta
fuera de esta certificacion.

Las referencias opcionales de `initialContext` no se deben confundir con
`identityReference`: el contexto de Authority actual usa esta ultima, no
`initialContext.identityId`. Las referencias de licencia y workspace y la
lista de capabilities de `initialContext` tienen prioridad sobre alternativas
de algunas operaciones en la implementacion actual. La seleccion de
referencias puede afectar el resultado, pero no sustituye evidencia.

## Responsabilidad y flujo

```text
HTTP / consumidor
  -> envelope de solicitud no confiable
  -> Universal Adapter -> Consumer Entry
  -> Evidence Provider -> Authorities
  -> Capability Binding (operaciones Core)
  -> Admission -> Dispatcher -> Runtime
```

1. **HTTP / adapter:** validar la forma y transportar la solicitud sin
   convertirla en identidad ni resolucion. El adapter delega, no autentica.
2. **Entry:** formar solicitudes a Authorities con las referencias elegidas;
   exigir pipeline y Binding antes de Admission. La respuesta puede incluir
   un eco de `initialContext`, que no es contexto autorizado.
3. **Provider / Authorities:** aportar evidencia y resoluciones desde
   dependencias confiables, sin aceptar metadata del consumidor como
   comprobacion. La implementacion real de esa vinculacion queda pendiente.
4. **Admission:** la politica oficial recibe principal y resoluciones
   proyectadas, no el input como autoridad. No se afirma que todas las
   relaciones entre referencias y resoluciones esten comprobadas.
5. **Runtime:** recibe la ejecucion admitida y su `ContextEnvelope`; no debe
   reutilizar el envelope de entrada como autorizacion.

## HTTP y contratos actuales

HTTP acepta el envelope anterior con campos requeridos y opcionales definidos
por `isConsumerIntegrationRequest`; valida la forma y solo permite operaciones
`core-execution`. Conserva referencias superiores y metadata, reconstruye la
operacion y conserva su payload. Reemplaza el `consumerId` de la operacion
por el declarado arriba y descarta `initialContext` sustituyendolo por `{}`.
El codigo no explica la razon. En consecuencia se pierden las referencias
HTTP de licencia y workspace; la capability puede derivarse de
`payload.capacidad`. Antes de modificar esto hay que definir el transporte
y su validacion como datos no confiables, sin habilitar confianza implicita.

`RuntimeRequest` contiene requestId, consumerId opcional, timestamp y payload.
`ConsumerIntegrationMetadata` contiene version de integracion, source y
correlacion. `ContextEnvelope` contiene systemContext y capabilityContext
opcional; no es el envelope no confiable propuesto. `ContextTransformer`
devuelve el envelope sin validacion ni copia.

## Evidencia de contrato y limites

Las pruebas en
[runtime-context-envelope-contract.test.cjs](../../packages/runtime-infrastructure/test/runtime-context-envelope-contract.test.cjs)
comprueban que referencias falsas llegan como solicitudes y no crean
resoluciones cuando las Authorities simuladas responden unavailable; que
evidencia unavailable detiene Authorities; y que la politica de Admission
recibe resoluciones simuladas proyectadas, no el objeto inicial. Las
Authorities de prueba no validan ni certifican identidades o permisos reales.

Los casos negativos no prueban rechazo universal de referencias falsas por
Authorities productivas: aun no existe esa integracion. La prueba positiva
no prueba preservacion HTTP. Entry y Bridge son accesibles a codigo con
acceso a sus instancias, y Core Client queda fuera de la senal Runtime.
Composicion y objetos mutables del mismo proceso requieren confianza.

## Proximo paso antes de produccion

Autorizar por separado una implementacion de preservacion HTTP con pruebas
de extremo a extremo usando dobles, manteniendo el input aislado de evidencia
y resoluciones. Definir verificacion de procedencia, vinculacion entre
referencias y evidencia, origen del `ContextEnvelope` admitido, limites de
acceso y manejo de mutabilidad antes de cualquier conexion real. No crear
Authorities ni reglas nuevas en esta fase.

Ver [certificacion HTTP previa](./UNTRUSTED-CONTEXT-TRANSPORT-CERTIFICATION.md).
