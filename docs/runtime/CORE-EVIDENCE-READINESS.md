# Core Evidence Readiness

## Estado: bloqueado para evidencia real

```text
Evidence Provider -> RuntimeEvidenceAdapter -> Authorities
 -> Capability Binding (Core) -> Admission -> Execution
```

`CoreRuntimeEvidence` contiene campos opacos opcionales para session,
identity, license, capability y workspace. En la ruta completa cada Authority
correspondiente requiere evidencia no nula antes de invocarse; Consumer Trust
usa validacion propia de credencial. La falta de provider o de un campo
detiene el flujo antes de Admission/Execution. `CoreExecutionAdapter` consume
la senal de admision, no autentica evidence.

El provider de la composicion oficial retorna unavailable.
`RuntimeEvidenceAdapter` proyecta valores y no verifica identidad del emisor,
integridad, frescura, ambito ni vinculacion a solicitud. Los servicios
Authority existentes no procesan evidence. Por tanto **no se puede certificar
que evidencia falsa sea rechazada**: una prueba suministra valores no
verificados desde un provider simulado y Authorities permisivas, y alcanza el
cliente simulado. Es un contraejemplo de la garantia general, no una prueba
de criptografia ni de un backend real.

El contexto del consumidor no sustituye al provider en la ruta probada. Un
provider inyectado por codigo privilegiado puede sin embargo suministrar
cualquier valor: la procedencia tampoco queda garantizada solo por el tipo.

## Contrato de integracion pendiente

Sin agregar un contrato publico en esta fase, debe acordarse con la fuente
autorizada que evidencias son obligatorias, su origen autenticado, integridad,
vigencia, ambito, correlacion con solicitud/consumidor y proteccion de replay;
Authorities deben verificarlas y emitir resoluciones vinculadas. Los datos
ausentes, invalidos o no verificables deben permanecer fail-closed. No existe
backend real autorizado en esta fase.

Ver [pruebas con dobles](../../packages/runtime-infrastructure/test/runtime-state-transition-certification.test.cjs)
y [matriz de Authorities](./AUTHORITY-READINESS-MATRIX.md).
