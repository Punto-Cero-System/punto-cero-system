# HTTP Trust Boundary: diseno y estado

## Dictamen

Preparado documentalmente; el transporte completo de referencias no esta
implementado ni certificado. No se cambia HTTP en esta fase: conservar
`initialContext` modificaria el comportamiento previamente certificado que
lo descarta. Admitir literalmente `workspaceReference`,
`capabilityReference` o `metadata` como claves superiores tambien cambiaria
el contrato, porque la validacion actual rechaza claves superiores desconocidas.

## Mapeo compatible propuesto

Sin agregar nombres al contrato existente, una futura version podria usar:

| Solicitud conceptual | Campo existente | Estado HTTP actual |
|---|---|---|
| consumerId | `consumerId` | Se conserva como declaracion no confiable; Entry usa despues el principal resuelto. |
| workspaceReference | `initialContext.workspaceId` | Aceptado por forma pero descartado antes de Entry. |
| capabilityReference | `initialContext.requestedCapabilityIds` | Aceptado por forma pero descartado; para Core tambien existe `operation.request.payload.capacidad`, que se conserva. |
| metadata | `initialContext.metadata` e `integrationMetadata` | Se descarta la primera; se conserva la segunda como dato descriptivo. |
| licencia requerida | `initialContext.licenseId` | Se descarta; su ausencia detiene la Authority de License para la operacion Core actual. |
| identidad/contexto | `identityReference?`, `contextReference?` | Se conservan como referencias, no como resoluciones. |

El contrato existente tambien exige `requestId`, `principalReference`,
`credentialReference`, `integrationMetadata`, `initialContext` y `operation`.
HTTP acepta solo `core-execution`. Valida la forma, reconstruye la operacion,
reemplaza su consumerId con el declarado y conserva el payload; Entry liga el
consumerId al principal resuelto y limpia las referencias wire de consumidor
e identidad antes de Core.

## Regla de confianza

```text
HTTP -> referencias / metadata no confiables -> Entry
     -> Evidence Provider -> Authorities -> Binding -> Admission -> Runtime
```

Referencias, metadata y payload solicitan o describen; no deben crear Evidence,
Authority Resolution ni AdmittedRuntimeContext. El provider y Authorities
configurados deben aportar resultados verificables; Admission decide a partir
de principal y resoluciones proyectadas. El payload conserva datos del
consumidor y su interpretacion por Core no esta certificada.

Las [pruebas HTTP locales](../../apps/system-runtime/test/runtime-untrusted-context-certification.test.cjs)
usan dobles y demuestran que una identidad falsa llega como referencia y no
autoriza, y que provider unavailable detiene el flujo incluso si el payload
alega evidencia, resolucion o admision. Para capability y
workspace falsos se detienen antes de esas Authorities por falta de licencia;
no demuestran resolucion ni transporte completo HTTP de esas referencias.
Las mismas pruebas ejercitan referencias completas solo en llamada directa al
adapter/Entry con dobles. No se ha certificado el transporte HTTP solicitado
de workspace y capability como `initialContext`.

Antes de habilitar preservacion, revisar su efecto observable y compatibilidad
con consumidores; acordar el mapeo, actualizar contratos y certificaciones
afectados y verificar que ningun dato se trate como autoridad. No habilitar
confianza implicita ni sustituir validacion real por los dobles.
