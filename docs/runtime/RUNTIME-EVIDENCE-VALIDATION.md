# Runtime Evidence: validacion y pendientes

## Implementacion actual

[`CoreRuntimeEvidence`](../../packages/runtime-contracts/src/runtime/CoreRuntimeEvidence.ts)
define cinco campos opcionales opacos: `sessionEvidence`, `identityEvidence`,
`licenseEvidence`, `capabilityEvidence` y `workspaceEvidence`.
`CoreEvidenceProvider.getEvidence` recibe solamente `requestId`.
[`RuntimeEvidenceAdapter`](../../packages/runtime-infrastructure/src/adapters/core-evidence/RuntimeEvidenceAdapter.ts)
los proyecta; no autentica, verifica ni enlaza su contenido.

En el flujo completo, cada una de las cinco etapas correspondientes requiere
un valor no nulo/no undefined antes de llamar a su Authority. Consumer Trust
recibe `credentialReference` y exige ademas el validador de trust configurado;
no tiene un campo de evidencia equivalente en ese contrato. Una referencia,
metadata, registro en memoria o valor con forma de evidencia no demuestra
autenticidad.

Provider ausente, unavailable o fallido; adaptador fallido; evidencia
faltante; o Authority unavailable detienen el flujo antes de Admission y
Runtime. La composicion oficial usa
[`UnavailableCoreEvidenceProvider`](../../packages/runtime-infrastructure/src/adapters/core-evidence/UnavailableCoreEvidenceProvider.ts)
y un validador de trust unavailable.

## Authorities existentes

`createAuthorities()` ya compone los seis puertos con sus clases, servicios y
repositorios de memoria. Consumer Trust retorna unavailable aun si encuentra
configuracion; los servicios Session, Identity, License, Capability y Workspace
tambien retornan unavailable. Los adaptadores actuales no validan ni consumen
evidencia real en sus servicios. No existe una ruta real de resolucion positiva.

Los contratos/puertos y adaptadores pendientes ya existen; crear otros
duplicaria la superficie sin aportar validacion. Falta integrar sus
implementaciones existentes con una fuente autorizada y verificable, sin
crear una Authority paralela ni inventar autorizaciones.

## Requisitos para futura evidencia verificable

Definir con la fuente de autoridad el contenido minimo y su relacion con
consumidor, sesion, identidad, licencia, capability, workspace y solicitud;
verificar procedencia, integridad, vigencia, ambito y replay antes de usarlo.
El contrato de campos `unknown` y `requestId` no establece estos requisitos.
Los fixtures y providers simulados prueban orden y fallos, no validez
criptografica, vinculacion real, usuarios ni produccion.

Ver [certificacion de transiciones](./RUNTIME-STATE-TRANSITION-CERTIFICATION.md).
