# Context Envelope: reglas de validacion propuestas

> Propuesta historica. La comprobacion implementada mantiene `capabilityContext`
> opcional; ver [estado actual](./RUNTIME-STATE-MACHINE-FINAL.md).

## Limite

`ContextEnvelope` es interno y se obtiene despues de Authorities y Admission;
no es un transporte HTTP. La propuesta no cambia su contrato ni Runtime
Execution y no esta conectada a codigo productivo.

## Forma minima deseada

Para ejecucion se propone comprobar `systemContext` y la presencia no nula de
`identity`, `organization`, `workspace` y `license`. Se solicita tambien
`capabilityContext` presente y estructuralmente valido para ejecucion.

**Brecha contractual:** `capabilityContext` es actualmente opcional y generico
(`unknown`); no existe un esquema que defina su estructura valida. Los
contextos simulados actuales pueden omitirlo. Exigirlo en Runtime seria un
cambio de comportamiento y necesita un esquema y una migracion aprobados.
Las pruebas de modelo usan un objeto de ejemplo y prueban solo presencia,
no una estructura universal para capability.

Los campos presentes pueden contener valores opacos. Su presencia no demuestra
que existan referencias validas ni prueba el origen, integridad o autorizacion
del contenido. Un envelope estructuralmente completo fabricado por una fuente
no confiable puede pasar una validacion de forma.

## Responsabilidades

- Identity Authority: identidad y su referencia.
- Authorities propietarias: organizacion/workspace, licencia y capabilities;
  no se introduce una Authority de organizacion nueva.
- Evidence Provider y verificador futuro: procedencia y validez de evidencia.
- Admission: decide con principal y resoluciones, no con input externo como
  autoridad.
- ContextEnvelopeValidator propuesto: solo comprueba forma, no autenticidad,
  correspondencia con resoluciones, inmutabilidad o proteccion contra replay.

Las [pruebas de modelo](../../apps/system-runtime/test/runtime-trust-boundary-model.test.cjs)
usan un validador de prueba y muestran el contraejemplo de una fuente no
confiable con forma completa. No cierran el bloqueo productivo: actualmente
Admission puede entregar un envelope incompleto desde una fabrica privilegiada
y Runtime no lo inspecciona.
