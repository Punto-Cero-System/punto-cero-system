# HTTP initialContext: transporte no confiable

## Estado

Hoy HTTP acepta la forma de `initialContext` pero lo sustituye por `{}` antes
de llamar Entry. Esta fase no modifica ese comportamiento. Las pruebas usan
un transporte simulado; no certifican preservacion por el handler real.

```text
HTTP Request -> UntrustedRuntimeRequest -> Validation
 -> Evidence Provider interno -> Authorities -> Admission
 -> Runtime Context Envelope -> Execution
```

## Preservacion propuesta

Conservar, sin elevar confianza, `identityId`, `tenantId`, `workspaceId`,
`licenseId`, `requestedCapabilityIds` y `metadata` cuando existan. Conservar
tambien `consumerId`, `identityReference`, `contextReference` y la
`correlationReference` de integration metadata como datos declarados. La
procedencia se expresa por su posicion en UntrustedRuntimeRequest, no por una
etiqueta proporcionada por el consumidor.

HTTP/Adapter y el validador pueden leer y validar la forma. Entry puede derivar
referencias para solicitar resoluciones a Authorities. Las Authorities
propietarias deciden; Evidence Provider aporta evidencia independiente.
Admission y Runtime no deben aceptar ninguna referencia o metadata externa
como Evidence, AuthorityResolution ni AdmissionResult.

Se rechazan propiedades estructurales no permitidas como `evidence` o
`admissionResult` en el request/contexto. La metadata y payload admiten datos
arbitrarios en el contrato actual: una clave con ese nombre dentro de ellos
sigue siendo dato no confiable, no se convierte automaticamente en autoridad.

## Migracion

1. Acordar mapeo, compatibilidad y esquema del transporte sin cambiar el
   contrato externo; la preservacion cambiara el comportamiento observable.
2. Mantener el contexto externo separado del envelope admitido y no inferir
   evidencia de sus campos. Definir verificacion real y referencias por etapa.
3. Implementar la preservacion solo tras aprobacion, actualizar pruebas HTTP
   reales locales y probar rechazos fail-closed con integraciones simuladas.
4. Antes de produccion validar evidencia/Authorities reales, vinculacion e
   integridad, replay y aislamiento privilegiado. No conectar Core sin permiso.

Las [pruebas de modelo](../../apps/system-runtime/test/runtime-trust-boundary-model.test.cjs)
verifican preservacion y rechazo en una simulacion, no en HTTP productivo.
Ver [auditoria HTTP actual](./HTTP-TRUST-TRANSPORT-FINAL.md).
