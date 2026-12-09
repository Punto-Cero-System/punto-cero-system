# HTTP Trust Transport Final

## Clasificacion

| Datos | Procedencia y tratamiento |
|---|---|
| `initialContext`, metadata, referencias, payload y consumerId declarado | Entrada no confiable: puede solicitar o describir, nunca prueba autorizacion. |
| `CoreRuntimeEvidence` | Debe venir de un provider interno confiable y validarse; su tipo opaco y status `available` no prueban origen ni validez. |
| Authority Resolution | Debe ser resultado de una Authority confiable ligada a la evidencia; las resoluciones positivas probadas son dobles. |
| AdmissionResult / contexto admitido | Deben proceder de Admission confiable tras resoluciones. Un objeto con la misma forma enviado por consumidor no concede Admission; la procedencia no esta garantizada frente a codigo privilegiado. |

## Diseno objetivo

```text
HTTP Request
 -> Untrusted Context Envelope
 -> Evidence Provider -> Authority Resolution -> Capability Binding
 -> Admission -> Trusted Runtime Context -> Execution
```

El contexto solo es confiable si sus futuras fuentes e integridad se validan;
el diagrama no afirma que ya exista esa garantia.

## Estado actual y pruebas

[`main.ts`](../../apps/system-runtime/src/main.ts) valida la estructura, admite
solo `core-execution`, conserva referencias superiores e integration metadata,
reconstruye la operacion y conserva su payload. Reemplaza `initialContext`
por `{}`. El transporte HTTP de workspace, licencia y lista de capabilities
en ese contexto no esta implementado. El campo `payload.capacidad` si viaja
como solicitud, no como resolucion.

Las [pruebas locales con dobles](../../apps/system-runtime/test/runtime-untrusted-context-certification.test.cjs)
demuestran que una identidad falsa llega como referencia mientras Identity
recibe la evidencia del provider simulado, y que un contexto/payload que afirma
evidence o admission no reemplaza un provider unavailable. La solicitud se
rechaza por falta de evidencia, **no** porque el payload haya sido validado o
rechazado por contenido. El payload manipulado se conserva como dato y su
interpretacion posterior por Core no esta certificada.

Los casos HTTP de capability y workspace falsos se detienen antes de esas
Authorities por la licencia descartada. No prueban su transporte ni
validacion completa. Quedan pendientes el transporte compatible de
`initialContext`, validacion de payload apropiada al contrato y verificaciones
con fuentes confiables; no se activa conexion real.

Ver [mapeo HTTP detallado](./HTTP-TRUST-BOUNDARY-DESIGN.md).
