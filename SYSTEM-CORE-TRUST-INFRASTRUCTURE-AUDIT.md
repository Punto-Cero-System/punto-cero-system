# System Core Trust Infrastructure Audit

Fecha: 2026-11-02
Alcance: packages/contracts, packages/execution-orchestration, packages/system-runtime y packages/runtime-contracts

## 1. Resumen

Hay un flujo de decisión en TypeScript y una barrera de ejecución en Python, pero todavía no existe infraestructura criptográfica operativa. Core prepara grants unsigned; Runtime valida claims y bloquea el executor mientras no se confirme confianza. Los contratos de transporte llevan execution_grant como objeto opaco y no requieren cambios para que una firma viaje.

## 2. Estado por paquete

| Paquete | Existe | Puede reutilizarse | Falta |
|---|---|---|---|
| contracts | ExecutionGrant v1/v2; v2 incluye signature nullable y signature metadata previa signed_payload_hash | Mantener v1/v2 para compatibilidad y añadir v3 para metadata payload_hash/issued_at | Nonce, contrato de revocación y política de canonicalización/hash |
| execution-orchestration | CoreExecutionPipeline, AuthorizationEngine inyectado, CoreGrantIssuer | Emitir solo tras ALLOW; separar interfaz SigningService en Core | SigningService concreto, canonicalizador aprobado, key registry y relación real con key_id |
| system-runtime | GrantVerifier, GrantExecutionRuntime; verificación estructural y fail-closed | Verificar issuer/audience/versión/expiración/bindings antes del executor | Allowlist runtime configurada, validador de hash con perfil común, firma criptográfica, trust anchors, replay/revocación |
| runtime-contracts | RuntimeRequest TS/Python y JSON Schema; execution_grant opcional y opaco | Transporte neutral del envelope sin inspeccionar claims | Tipado de grant versionado es opcional; no hace falta para transporte opaco |

## 3. Hallazgos específicos

### Contratos

ExecutionGrant v1/v2 existen. La firma v2 usa signed_payload_hash y no incluye issued_at dentro de la metadata. CoreGrantIssuer genera grant v2 con signature null; no prepara un digest ni firma. Para evitar cambiar silenciosamente el significado de v2, los nuevos campos deben ir en ExecutionGrant v3 y v2 conservar su forma.

### Core y providers

CoreExecutionPipeline ejecuta resoluciones inyectadas y AuthorizationEngine de Core antes de pedir el grant. Las fuentes de Identity, Organization, Workspace, Membership, License, Entitlement y Consumer Assignment auditadas son configuradas en memoria; no hay provisioning productivo. Esta fase no debe suplir esos providers ni fabricar subject, grants o claves.

La emisión puede depender de criptografía/canonicalización solo cuando se inyecte un signer real. Un contrato SigningService puede definirse ahora sin devolver claves privadas ni disponer de implementación.

### Runtime

GrantVerifier valida envelope v2 de forma estructural, issuer, audience, fechas, request binding y snapshot de payload. verify devuelve false hasta que exista verificación criptográfica; GrantExecutionRuntime no llama al executor si valid es false. AuthorizationRuntime permanece en el camino legacy explícito y no forma parte del camino protegido de grants.

La validación actual de firma espera algorithm, key_id, signature y signed_payload_hash; no valida allowlist de key IDs, metadata issued_at ni digest canónico. La fase actualizará la forma de metadata, pero el verificador seguirá rechazando si falta validador de hash o firma criptográfica.

### Runtime Contracts y Bridge boundary

RuntimeRequest y su JSON Schema permiten execution_grant como objeto opaco. El contrato de transporte no interpreta issuer, audience, signature ni permisos. No se requiere modificar Runtime Bridge ni agregar lógica de grant al transporte.

## 4. Dependencias y bloqueos

| Función futura | Dependencia |
|---|---|
| Crear signature metadata | SigningService concreto, formato canónico, hash/profile y fuente de clave activa |
| Verificar payload_hash | Canonicalizador/hash versionado compartido TypeScript/Python |
| Verificar firma | Algoritmo aprobado, key registry/trust anchors y verificador criptográfico |
| Validar key_id/revocación de clave | Registro de claves y estado de rotación/revocación |
| Replay protection | Nonce único, almacenamiento atómico de grants consumidos y política de clock skew |
| Revocar grant por cambio de gobierno | Evento/registro de revocación emitido por Core y consulta fail-closed desde Runtime |
| Ejecutar | Executor productivo y composición de host; fuera de esta fase |

## 5. Conclusión

La infraestructura actual sirve como frontera de rechazo estructural, no como prueba de procedencia confiable. La mejora segura en esta fase es versionar el metadata de firma, crear solo el puerto SigningService, validar metadata/configuración explícitas en Runtime y documentar las piezas que no se implementan. No se debe permitir ejecución hasta añadir verificación criptográfica real.
