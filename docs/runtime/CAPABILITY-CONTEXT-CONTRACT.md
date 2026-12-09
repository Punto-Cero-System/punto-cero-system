# Capability Context: contrato pendiente

`ContextEnvelope` conserva `capabilityContext?: TCapabilityContext`, con
`unknown` por defecto. No se define estructura ni se exige su presencia.
Dentro de `systemContext`, identidad, organizacion, workspace y licencia son
contenedores genericos; no existen campos publicos separados llamados
`identityContext`, `workspaceContext` o `licenseContext`.

En el flujo actual la Authority de Capability recibe cada referencia solicitada
y evidencia del provider, y devuelve una `CapabilityResolution`. La
implementacion compuesta devuelve `unavailable`; un resultado positivo solo
se ha demostrado con dobles. La resolucion no es `capabilityContext`.

```text
Referencia no confiable -> Capability Authority -> resolucion
    -> verificador de evidencia -> Capability Binding (Core) -> Admission
```

La AdmissionPolicy actual exige al menos una resolucion habilitada para
**todas** las operaciones que pasan por el pipeline, aun si el envelope no
incluye `capabilityContext`. Para `core-execution`, ademas, `payload.capacidad`
debe ser no vacia y coincidir con una resolucion habilitada. La operacion
`authorization` desde consumidor se rechaza antes del pipeline. Las referencias
pueden venir de `initialContext` o de la operacion; no son autorizacion.

La Authority y, para Core, Capability Binding verifican la resolucion; Admission
decide. La autenticidad de evidencia y la procedencia de la futura Authority
siguen pendientes. Antes de exigir `capabilityContext`, acordar su contrato,
emisor, referencia a resoluciones y politica de compatibilidad; no se activa
obligatoriedad en esta fase.
