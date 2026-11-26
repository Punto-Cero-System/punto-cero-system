# System Core Trust Infrastructure Design

Fecha: 2026-11-02
Estado: diseño y puertos estructurales; sin firma ni trust providers operativos

## 1. Principios

- System Core resuelve el contexto y AuthorizationEngine decide.
- Core emite ExecutionGrant únicamente después de ALLOW.
- SigningService vive dentro del límite de Core y nunca expone material privado.
- Runtime verifica el envelope y ejecuta solo si todos los verificadores futuros pasan.
- Runtime no consulta Membership, License, Entitlement ni políticas para reautorizar.
- Bridge transporta el grant de forma opaca.
- Ausencia de configuración o validación confiable siempre rechaza.

## 2. Arquitectura

    CoreExecutionPipeline
             |
             v
       AuthorizationEngine
             |
           ALLOW
             v
        CoreGrantIssuer
             |
             v
       SigningService port
             |
             v
       ExecutionGrant v3
             |
       opaque transport
             v
       RuntimeVerifier
             |
        verified only
             v
          Executor

El puerto SigningService definido en Core no tiene una implementación en esta fase. CoreGrantIssuer sigue produciendo signature=null. La ruta Runtime acepta la solicitud únicamente después de la futura verificación criptográfica; actualmente no la acepta.

## 3. Signing Service

El servicio de Core queda representado por la interfaz SigningService en packages/execution-orchestration/src/trust/SigningService.ts.

Responsabilidades futuras:

- rechazar algoritmos fuera de la política aprobada;
- resolver referencia de clave activa por key_id y algoritmo;
- firmar una representación canónica de claims del grant;
- devolver metadata ExecutionGrantSignature;
- no devolver ni serializar claves privadas.

La interfaz recibe canonical_payload, payload_hash, referencia pública de clave y issued_at. No hay clase concreta, algoritmo, key material, HSM, Azure, AWS, Vault ni fallback local. La canonicalización debe fijarse entre TypeScript y Python antes de conectar una implementación.

## 4. ExecutionGrant v3 y firma

ExecutionGrant v3 versiona la forma nueva y conserva v1/v2 con sus esquemas anteriores.

ExecutionGrantSignature contiene:

| Campo | Uso | Validación futura |
|---|---|---|
| algorithm | Identifica el algoritmo usado | Allowlist local de Core y Runtime; nunca negociado por request |
| key_id | Referencia a la clave emisora | Debe existir y estar activa en Key Registry/trust config |
| signature | Firma sobre el hash canónico | Solo la genera Core; Runtime la verifica |
| payload_hash | Hash de claims canónicos sin el campo signature, incluyendo payload_binding | Runtime recalcula bajo el perfil versionado y compara |
| issued_at | Momento en que se produjo metadata de firma | Timestamp con zona horaria, dentro del periodo válido del grant |

En esta etapa los valores de firma no se generan. El tipo solo define el envelope futuro. Runtime comprueba presencia, formato básico, algoritmo/key_id allowlisted explícitamente y timestamp; una allowlist de texto no prueba confianza. No se calcula hash real porque aún no está acordado el perfil de canonicalización y no se verifica firma.

## 5. Runtime Verification Boundary

El GrantVerifier prepara estos controles técnicos:

1. Estructura estricta y versión v3 soportada.
2. Issuer permitido por configuración local.
3. Audience igual al Runtime receptor.
4. decision=ALLOW, expiración y binding con request/payload.
5. Metadata signature con algorithm, key_id, signature, payload_hash e issued_at.
6. Algorithm y key_id deben estar en allowlists explícitas; si faltan listas, se rechaza.
7. PayloadHashValidator es un puerto opcional. Sin implementación/configuración, payload_hash queda sin validar y verify rechaza.
8. La firma criptográfica todavía no se valida y verify devuelve valid=false incluso si los checks estructurales y el hash futuro pasan.
9. GrantExecutionRuntime no llama al executor si verification.valid es false.

El verifier no evalúa identidad, membership, licencias, entitlements, capability permissions ni autorización. No se añade lógica de permisos a Runtime.

## 6. GrantReplayProtection

Diseño, sin almacenamiento ni implementación:

- Nonce: cada grant debe llevar un valor impredecible, único y emitido por Core. No se deriva de request_id. El contrato v3 actual todavía no lo contiene; debe agregarse mediante cambio versionado antes de activar replay protection.
- grant_id: identificador único distinto del request_id y del nonce; el actual grant_id determinista derivado de request_id no satisface single-use.
- Expiration: grants de corta duración; rechazar después de expires_at y limitar el TTL máximo por política de Runtime.
- Single-use: consumir nonce/grant_id atómicamente antes del executor. Una segunda entrega se rechaza, incluso en concurrencia.
- Clock skew: aceptar solo una tolerancia pequeña, explícita y desplegada en ambas fronteras; no definir default implícito. Si reloj o política no está disponible, fail closed.
- Sin replay store no se afirma single-use. Un verifier sin almacenamiento no debe reportar protección anti-replay.

## 7. Key Registry, rotation y trust anchors

Diseño, sin provider:

- Key Registry mantiene key_id, algoritmo, estado, vigencia, versión, propósito y huella de clave pública.
- La clave privada permanece detrás del límite de SigningService; no aparece en ExecutionGrant, logs, requests ni Runtime.
- Runtime recibe trust anchors públicos por configuración controlada de despliegue, fuera del request.
- Rotación: publicar la nueva clave pública antes de firmar con su key_id; permitir una ventana de coexistencia acotada; retirar clave antigua al expirar grants firmados con ella.
- Key Version identifica material/versionado inmutable; no se reutiliza key_id para material distinto.
- Revocation: key comprometida/revocada se rechaza inmediatamente según política fail-closed; establecer propagación/cache antes de producción.
- Una lista local de key_id en esta fase solo comprueba metadata y no sustituye un Key Registry o trust anchor criptográfico.

## 8. Grant Revocation y cambios de gobierno

El grant representa una decisión Core al momento de emisión y vive hasta expires_at salvo revocación explícita. Runtime no vuelve a calcular licencias ni membresías.

- Licencia expira o se suspende: Core revoca los grants activos vinculados a esa licencia o deja que grants muy cortos expiren; Runtime consulta la fuente técnica de revocación antes de ejecutar.
- Membership cambia o se elimina: Core revoca grants asociados a esa membership; Runtime no re-resuelve membership.
- Organization suspendida: Core emite revocación para grants activos de esa organización.
- Workspace eliminado o deshabilitado: Core revoca los grants emitidos para ese workspace.
- La revocación lleva grant_id/reason_code/issued_at y correlación Core, protegidos por el canal de confianza; Runtime falla cerrado si un chequeo obligatorio no está disponible.
- Sin registro persistente/stream de revocaciones, solo la expiración limita la validez. No se promete revocación inmediata.

## 9. Dependencias y riesgos

| Elemento | Estado |
|---|---|
| Canonicalización interlinguaje | Pendiente de perfil versionado y encoding |
| Hash del grant | Puerto preparado, sin implementación ni comparación |
| Firma Core | Solo interfaz; no algoritmo ni clave |
| Verificación Runtime | Metadata estructural; cryptographic verify pendiente |
| Key Registry/trust anchors | Diseño, no implementado |
| Replay protection | Diseño, no nonce ni store |
| Grant revocation | Diseño, no fuente persistente |
| Providers Core | Configurados en memoria; fuentes reales pendientes |
| Executor/host | Inyectable; no integración E2E |

Riesgos principales: interpretación distinta del hash entre TypeScript/Python, falsificación de metadata sin firma, reuso de grant_id determinista, revocación tardía y acceso al camino legacy AuthorizationRuntime.

## 10. Secuencia recomendada

1. Aprobar el contrato v3 y canonicalización/hash profile.
2. Elegir algoritmo y formato de firma, sin permitir negociación por request.
3. Implementar Key Registry/SigningService dentro del boundary Core, con key storage seguro fuera de código.
4. Distribuir trust anchors y verificar firma en Runtime.
5. Añadir nonce y replay store atómico.
6. Añadir revocation store/stream derivado de eventos Core.
7. Probar casos positivos/negativos antes de conectar executor/Bridge.
8. Integrar Runtime execution solo después de verificación criptográfica completa.

Hasta entonces, grants unsigned o metadata-only deben seguir siendo rechazados.
