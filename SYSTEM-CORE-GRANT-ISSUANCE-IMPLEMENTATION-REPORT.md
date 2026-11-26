# SYSTEM CORE GRANT ISSUANCE IMPLEMENTATION REPORT

Fecha: 2026-11-02
Fase: 3D — Core ExecutionGrant issuance y preparación del Trust Layer

## 1. Resultado

Se implementó la preparación estructural para emitir ExecutionGrant v2 desde Core y validar su estructura en Runtime. No se implementó firma ni verificación criptográfica. Por eso el grant generado lleva signature null y Runtime lo rechaza para ejecución; no se afirma una confianza criptográfica ni una ejecución E2E.

## 2. Auditoría de emisión

El CoreExecutionPipeline existente recibe providers/resolvers por inyección, evalúa Identity, Organization, Workspace, Membership, License, Entitlement, asignación de Consumer y AuthorizationEngine. Los providers auditados son configurados en memoria. No se encontró un System Entry productivo, persistencia de gobierno, signer, key store ni conexión de despacho Core → Bridge → Runtime.

El pipeline aplica cuotas fail-closed cuando existen límites sin evaluador. Esta fase no agregó datos de ejemplo ni reemplazó providers.

## 3. Contratos y componentes implementados

- ExecutionGrant v1 se conserva para compatibilidad de fuentes.
- ExecutionGrant v2 agrega issuer y audience obligatoria, decision ALLOW, binding de identidad/organización/workspace/membership/consumer/capability/action/license/entitlement/assignment/policy, payload snapshot, timestamps y campo signature nullable.
- ExecutionGrantSignature define algorithm, key_id, signature y signed_payload_hash, sin implementar criptografía.
- ExecutionDecision puede transportar el contexto de gobierno resuelto por Core.
- CoreGrantIssuer solo acepta ALLOW, exige request_id, policy_reference, contexto completo, audience y TTL explícitos; genera un grant v2 con signature null.
- CoreExecutionPipeline invoca CoreGrantIssuer solo tras AuthorizationEngine ALLOW, registra execution-grant-prepared y devuelve el grant preparado. No lo despacha.
- Runtime GrantVerifier valida versión, issuer, audience, decisión, vigencia, referencias ligadas al request, igualdad del payload y forma de metadata de firma.
- GrantVerifier distingue validez estructural de confianza: verify devuelve valid=false mientras no exista verificación criptográfica.
- GrantExecutionRuntime solo ejecuta con resultado trusted válido, por lo que grants unsigned o metadata-only fallan cerrado.
- AuthorizationRuntime se conserva como legacy; no fue borrado.

## 4. Archivos creados o modificados en esta fase

- packages/contracts/src/foundation/execution/ExecutionGrant.ts
- packages/contracts/src/foundation/execution/ExecutionDecision.ts
- packages/execution-orchestration/src/CoreGrantIssuer.ts
- packages/execution-orchestration/src/CoreExecutionPipeline.ts
- packages/execution-orchestration/src/ExecutionGrantIssuer.ts
- packages/execution-orchestration/src/index.ts
- packages/system-runtime/src/system_runtime/grant_verifier.py
- packages/system-runtime/src/system_runtime/integration/granted_execution.py
- SYSTEM-CORE-GRANT-TRUST-LAYER-DESIGN.md
- SYSTEM-CORE-GRANT-ISSUANCE-IMPLEMENTATION-REPORT.md

El documento SYSTEM-CORE-GRANT-ISSUANCE-AUDIT.md registra el estado observado al inicio de la fase; se mantuvo como auditoría de referencia.

## 5. Validaciones realizadas

- tsc --project packages/contracts/tsconfig.json --noEmit: pasó.
- tsc --project packages/execution-orchestration/tsconfig.governance.json --noEmit: pasó.
- Parseo AST de grant_verifier.py, integration/granted_execution.py e integration/runtime.py: pasó.
- Importación Python de GrantVerifier, CoreRuntime y GrantExecutionRuntime: pasó.
- Revisión estática de imports y dirección de dependencias: contracts no depende de orchestration ni Runtime; orchestration depende de contracts, AuthorizationEngine y su issuer local; Runtime Python no importa paquetes TypeScript. No se observó ciclo en la ruta revisada.
- No se ejecutaron tests ni pruebas E2E, según el alcance de esta fase.
- No se ejecutó ni certificó una llamada a Runtime.

La primera revisión de import Python intentó importar un símbolo Runtime que el módulo no exporta; se corrigió al nombre exportado CoreRuntime. La revisión final AST/import pasó.

## 6. AuthorizationRuntime legacy y migración

AuthorizationRuntime Python sigue implementando una decisión local basada en reglas de acción. El camino protegido CoreRuntime.ejecutar recibe GrantExecutionRuntime y delega en GrantVerifier; no consulta AuthorizationRuntime. La ruta previa se conserva como método explícito ejecutar_legacy, cuyo cuerpo sí llama self._autorizacion.autorizar.

Por tanto, AuthorizationRuntime está fuera del camino principal de grants, pero no está eliminado ni inaccesible. Si una entrada de producto invoca ejecutar_legacy, podría reintroducir una decisión local separada y contradecir la autoridad única de Core. La migración futura debe dirigir los callers de ejecución protegida a ejecutar con un grant validado y retirar ejecutar_legacy después de inventariar dependencias y preservar compatibilidad operativa. En esta fase no se borró código antiguo.
## 7. Riesgos y bloqueos restantes

1. Firma: signature es null; no hay signer, algoritmo aprobado, canonicalización interoperable, key_id confiable ni verificación de firma.
2. Replay y revocación: no hay nonce único, almacén anti-replay ni fuente de revocación.
3. ID: grant_id se deriva de request_id; no acredita unicidad global ni protege contra replay.
4. Providers y autenticación: las fuentes de Identity, Organization, Workspace, Membership, License y Entitlement son configuradas en memoria; authenticated_subject debe proceder de un System Entry autenticado que no existe aún.
5. Dispatch: pipeline devuelve el grant preparado y no conecta Runtime Bridge ni un executor productivo.
6. AuthorizationRuntime sigue disponible en camino legacy explícito; su retiro requerirá migración controlada.
7. No se valida persistencia durable de CoreAuditSink.

Por estos bloqueos, el Runtime no ejecuta grants de esta fase. La aceptación estructural no constituye autorización confiable.

## 8. Límites respetados

No se implementaron claves externas, JWT, firma criptográfica ni infraestructura de seguridad externa. No se añadieron reglas verticales ni lógica de permisos en Runtime. Bridge permanece fuera del flujo de decisión y no se modificó en esta fase.

No se modificaron Legal, Medical, One, Business, System AI ni certificaciones. No hubo commits ni pushes.

## 9. Próximo paso recomendado

Implementar y validar por separado el formato canónico versionado y la firma en Core, con verificación criptográfica fail-closed en Runtime y trust configuration fuera del request. Después agregar controles anti-replay/revocación y un host de integración. Solo entonces ejecutar pruebas positivas y negativas del boundary; mantener la ejecución bloqueada hasta cerrar esos controles.

