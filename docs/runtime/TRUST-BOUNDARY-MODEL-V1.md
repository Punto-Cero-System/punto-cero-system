# Trust Boundary Model v1

> Diseno historico. La verificacion integrada ocurre despues de Authorities,
> no antes como en el modelo; ver [estado actual](./RUNTIME-STATE-MACHINE-FINAL.md).

## Alcance

Diseno y pruebas con dobles. No modifica contratos existentes ni conecta el
modelo propuesto al HTTP, las Authorities o Runtime productivos. El modelo
no acredita autenticidad ni sustituye ninguna Authority.

```text
HTTP / Consumer -> UntrustedRuntimeRequest -> UntrustedRequestValidator
 -> Evidence Provider interno -> Authorities -> Admission Decision
 -> ContextEnvelope interno -> Execution
```

La decision y el envelope son productos internos separados. La validacion
estructural de la solicitud se realiza antes de las Authorities; la del
envelope se propone despues de Admission y antes de Execution.

## UntrustedRuntimeRequest propuesto

No es un nuevo contrato publico implementado. El siguiente esquema documental
reutiliza las referencias del contrato existente y conserva su origen:

```typescript
type UntrustedRuntimeRequest = {
  requestId: string
  consumerReference: string
  workspaceReference?: string
  capabilityReferences?: readonly string[]
  correlationReference?: string
  externalMetadata?: Readonly<Record<string, unknown>>
  initialContext: ConsumerInitialContext
}
```

Los campos son datos del consumidor. Una implementacion futura tambien debe
conservar los demas campos requeridos para Entry, incluidas las referencias
de sesion y credencial y la operacion, sin transformarlas en evidencia.
`initialContext` contiene `identityId?`, `tenantId?`, `workspaceId?`,
`licenseId?`, `requestedCapabilityIds?` y `metadata?`. En el contrato actual
esas referencias son opcionales; su obligatoriedad se evalua en la etapa
propietaria, no se inventa aqui.

El envelope externo no admite propiedades estructurales para `evidence`,
resultados de Authorities, Admission o ContextEnvelope. La metadata y el
payload son arbitrarios y pueden contener esas palabras como datos; nunca se
deben promover a autoridad. No se propone filtrar metadata arbitraria como
si eso garantizara su seguridad.

## UntrustedRequestValidator propuesto

Valida forma y campos permitidos antes de Authorities, sin autenticar datos.
Las pruebas reutilizan el validador real de estructura
`isConsumerIntegrationRequest` y una proyeccion de transporte **simulada**.
El codigo productivo no implementa ni usa aun un
`UntrustedRequestValidator` con este nombre.

El provider interno suministra Evidence de forma separada; las Authorities
reciben referencias solicitadas y deciden sus resoluciones. Admission recibe
principal y resoluciones proyectadas, no metadata como autoridad. El
ContextEnvelope procede de una fabrica interna inyectada despues de Admission.
Su origen e integridad frente a codigo privilegiado aun no estan garantizados.

## Verificacion de evidencia propuesta

`CoreEvidenceVerificationPort` seria un puerto interno que recibe evidencia
del provider y contexto de correlacion, y devuelve evidencia verificada,
`rejected` o `unavailable`. `UnavailableEvidenceVerifier` devolveria siempre
`unavailable`; un doble puede devolver `verified` para probar el flujo.
El modelo de prueba detiene Authorities cuando el doble rechaza o no esta
disponible. No existe todavia una implementacion ni un verificador productivo
con esos nombres, y el doble positivo no demuestra autenticidad.

## Pruebas y limites

Las [pruebas de modelo](../../apps/system-runtime/test/runtime-trust-boundary-model.test.cjs)
ejercitan un transporte HTTP simulado que conserva `initialContext`, validacion
de estructura existente y transiciones con dobles. **No** prueban preservacion
en HTTP productivo: este actualmente lo descarta. La evidencia simulada y las
resoluciones simuladas no demuestran autenticidad real.

El verificador de evidencia real sigue pendiente; ni el provider ni valores
`unknown` prueban validez por su forma. Ver
[reglas del envelope](./CONTEXT-ENVELOPE-VALIDATION-RULES.md) y
[diseno HTTP](./HTTP-INITIAL-CONTEXT-TRANSPORT-DESIGN.md).
