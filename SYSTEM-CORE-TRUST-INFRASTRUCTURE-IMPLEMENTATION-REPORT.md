# System Core Trust Infrastructure Implementation Report

Fecha: 2026-11-02
Fase: 4 — Trust Infrastructure

## 1. Auditoría

Se revisaron los documentos de autoridad/runtime/grant requeridos y los paquetes contracts, execution-orchestration, system-runtime y runtime-contracts. El detalle está en SYSTEM-CORE-TRUST-INFRASTRUCTURE-AUDIT.md.

Estado inicial:
- CoreGrantIssuer emitía ExecutionGrant v2 con signature=null.
- Runtime validaba estructura y bindings, pero no verificaba hash criptográfico ni firma.
- GrantExecutionRuntime ya fallaba cerrado antes de invocar executor cuando verify devolvía false.
- RuntimeRequest llevaba execution_grant como objeto opaco; no se necesitaba cambiar Bridge ni runtime-contracts.
- No existía SigningService, key registry, replay store ni revocation provider.
- Identity, organization, workspace, membership y licensing providers siguen siendo configuraciones in-memory auditadas previamente.

## 2. Cambios implementados

- Se mantuvieron ExecutionGrant v1 y v2 con sus esquemas previos.
- Se añadió ExecutionGrant v3 para versionar el nuevo formato de metadata de firma.
- CoreGrantIssuer y CoreExecutionPipeline ahora producen/tipifican v3, todavía con signature=null.
- Se creó y exportó la interfaz Core SigningService.
- Runtime GrantVerifier valida metadata v3, timestamp, algorithm/key_id contra allowlists explícitas, y permite inyectar un PayloadHashValidator.
- La interfaz hash no tiene implementación. La verificación criptográfica permanece sin implementar y verify sigue devolviendo valid=false.
- Replay, Key Registry/rotation/trust anchors y revocation se documentaron; no se implementaron stores ni providers.

## 3. Signing Service

Se añadió packages/execution-orchestration/src/trust/SigningService.ts como puerto TypeScript. Expone validación de algoritmos, selección de referencia de clave activa y firma de payload canónico. No contiene algoritmo ni material privado, no crea claves y no conecta proveedores externos.

## 4. Grant Signature

ExecutionGrantSignature v3 contiene algorithm, key_id, signature, payload_hash e issued_at. El contrato no afirma que esos datos sean auténticos. El issuer real no existe, por lo que CoreGrantIssuer deja signature en null.

## 5. Runtime Verification

GrantVerifier comprueba claims v3, issuer, audience, expiración, binding request/payload y estructura de firma. Solo acepta metadata cuyos algorithm/key_id estén permitidos por configuración explícita. PayloadHashValidator es un Protocol sin implementación; sin él el hash no queda validado. Firma criptográfica no se verifica. Runtime conserva fail-closed y no ejecuta grants de esta fase.

## 6. Replay Protection

Documentado, no implementado:
- nonce impredecible y diferente de request_id/grant_id;
- grant_id único y single-use;
- consumo atómico antes de ejecutar;
- TTL máximo y expires_at;
- clock skew explícito con rechazo cuando no hay política/reloj;
- ausencia de store significa que no existe replay protection real.

El contrato v3 todavía no contiene nonce; debe evolucionarse antes de habilitar esta defensa. El grant_id actual derivado de request_id no es único de forma suficiente.

## 7. Key Management

Documentados Key Registry, key_id/Key Version, estados de clave, trust anchors públicos en Runtime, rotación con overlap acotado y revocación fail-closed. No se creó registry ni se conectó HSM, Azure, AWS, Vault o llaves reales.

## 8. Revocation

Documentada revocación de grants ante expiración/suspensión de licencia, cambio de membership, suspensión de organización y deshabilitación/eliminación de workspace. Core emite revocaciones; Runtime consulta estado técnico por grant_id y no recalcula policy. Sin storage/stream no hay revocación inmediata garantizada.

## 9. Bloqueos restantes

1. Aprobar canonicalización común TypeScript/Python y formato payload_hash.
2. Elegir algoritmo/encoding de firma.
3. Implementar signer real de Core y trust anchors verificables de Runtime.
4. Definir provisioning/rotación/revocación de claves.
5. Agregar nonce al contrato y storage anti-replay atómico.
6. Implementar fuente de revocación y política de propagación.
7. Conectar providers reales y un executor/host productivo; fuera del objetivo de esta fase.
8. Migrar callers del camino legacy AuthorizationRuntime.

No hubo tests, Business, E2E, Bridge ni certificaciones.

## 10. Próxima fase recomendada

Cerrar la especificación canónica v3 y las decisiones de criptografía; después implementar SigningService concreto en Core y verificación de firma en Runtime usando trust anchors, con pruebas negativas antes de habilitar cualquier executor. Mantener grants sin firma verificada bloqueados.

