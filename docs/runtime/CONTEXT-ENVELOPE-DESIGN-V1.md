# Context Envelope v1: diseno de transporte no confiable

## Alcance

Propuesta documental: no crea tipos ni cambia firmas publicas, el transporte
HTTP ni el comportamiento de produccion. Las pruebas usan dobles en memoria.
La composicion actual mantiene el provider de evidencia unavailable.

```text
Consumer
  -> HTTP Transport
  -> Untrusted Envelope
  -> Consumer Entry
  -> Evidence Resolution
  -> Authorities
  -> Capability Binding (operaciones Core)
  -> Admission
  -> Runtime Execution
```

El consumidor solicita, el provider suministra evidencia, las Authorities
resuelven y Admission decide. El diagrama es el flujo propuesto: HTTP aun
descarta `initialContext`, por lo que su transporte completo no esta
implementado ni certificado.

## Contratos y procedencia

| Concepto | Campos / origen | Confianza y responsabilidad |
|---|---|---|
| **ConsumerRequestEnvelope** (nombre de diseno) | Reutiliza `ConsumerIntegrationRequest`: `requestId`, `consumerId`, `principalReference`, `credentialReference`, `identityReference?`, `contextReference?`, `integrationMetadata`, `initialContext`, `operation`. | Todo procede del consumidor y es no confiable. Su forma no autentica; referencias y comando pueden influir en que se solicita, no prueban autorizacion. |
| **RuntimeContextEnvelope** (nombre de diseno) | El tipo actual `ContextEnvelope` contiene `systemContext` y `capabilityContext?`. Tras Admission la composicion actual lo obtiene de una fabrica inyectada. | Debe provenir de composicion interna confiable, no de HTTP. Hoy el tipo no verifica procedencia ni que el contenido derive de resoluciones; una fabrica privilegiada puede producir cualquier valor. |
| **CoreRuntimeEvidence** | Contrato existente con `sessionEvidence?`, `identityEvidence?`, `licenseEvidence?`, `capabilityEvidence?`, `workspaceEvidence?`; obtenidos mediante provider configurado. | Los campos son opacos y opcionales. Un objeto con esa forma no es evidencia verificada por si mismo; procedencia y validez dependen de la futura integracion confiable. |
| **AuthorityResolution** (concepto, no tipo nuevo) | Resultados de Consumer Trust, Session, Identity, License, Capability y Workspace producidos por las Authorities configuradas. | Son salidas separadas de las referencias. Su validez y vinculacion con evidencia deben ser responsabilidad de una fuente confiable; los dobles no certifican dicha vinculacion. |

`RuntimeRequest` existente contiene `requestId`, `consumerId?`, `timestamp`
y `payload`; no es evidencia. `ConsumerIntegrationMetadata` contiene
`integrationVersion`, `source?` y `correlationReference?`; todos son datos
descriptivos no confiables.

## Datos permitidos y datos que nunca se confian desde HTTP

El consumidor puede enviar referencias de identidad, sesion, credencial,
workspace, licencia y capabilities; `initialContext` admite `identityId?`,
`tenantId?`, `workspaceId?`, `licenseId?`, `requestedCapabilityIds?` y
`metadata?`. Tambien puede enviar metadata de integracion y una operacion.
Las referencias son solicitudes, no resoluciones. `initialContext.metadata` y
el payload son datos no confiables incluso si contienen nombres como
`resolved`, `enabled`, `admitted` o `evidence`.

El principal verificado, resultados de Authorities, evidencia del provider,
decision de Admission, senal de ejecucion admitida y envelope posterior a
Admission deben provenir de componentes internos configurados, nunca de
campos HTTP. El payload puede llegar a Core despues de Admission: esta fase
no certifica su interpretacion por Core.

Hoy HTTP valida la forma del body, acepta solo `core-execution`, conserva las
referencias superiores y metadata, reconstruye la operacion y conserva su
payload. Reemplaza el consumerId de operacion por el declarado arriba y
`initialContext` por `{}`. El codigo no indica por que. En Entry, referencias
de `initialContext` pueden seleccionar solicitudes a Authorities cuando la
entrada se llama directamente; una respuesta puede devolver ese contexto
como eco, no como contexto autorizado.

## Amenazas y limites actuales

| Amenaza | Tratamiento / limite |
|---|---|
| Identity spoofing | `identityReference` es una solicitud a Identity, no una identidad validada. Verificacion real y vinculacion con evidencia pendientes. |
| Workspace spoofing | El identificador solicitado no crea una resolucion. HTTP actualmente lo descarta del contexto inicial; validacion real pendiente. |
| Capability spoofing | Las referencias no habilitan capabilities; para Core se compara la capability solicitada con resoluciones. La validez real de estas aun no esta certificada. |
| Replay de referencias | Referencias y requestId pueden repetirse; no se ha certificado antirreplay de solicitudes o evidencia. La senal interna de ejecucion de un uso no sustituye ese control. |
| Manipulacion de metadata | Metadata se trata como informativa por la politica oficial; no debe conferir autoridad. Dependencias inyectadas arbitrarias estan fuera de esta garantia. |

Consumer Entry es la frontera del flujo oficial, pero es accesible
directamente a codigo con su instancia. Runtime Bridge permite consultas
directas y Core Client puede invocarse fuera de la senal. La composicion y el
codigo privilegiado del proceso no estan aislados por esta barrera.

## Evidencia y siguiente paso

Las [pruebas de diseno](../../apps/system-runtime/test/runtime-context-envelope-design.test.cjs)
demuestran con dobles la separacion de referencias, evidencia, resoluciones,
politica y fabrica interna. La prueba de fabrica muestra la composicion
controlada, no que la API imponga procedencia interna a cualquier llamador.
La prueba positiva no atraviesa HTTP ni autentica usuarios reales.

Antes de produccion: disenar y autorizar preservacion de referencias HTTP como
entrada no confiable; definir procedencia y vinculacion de evidencia y
resoluciones, origen del envelope admitido, controles de replay y aislamiento
de accesos. Mantener fail-closed y no habilitar conexion real en esta fase.

Ver [diseno previo](./CONTEXT-ENVELOPE-TRANSPORT-DESIGN.md).
