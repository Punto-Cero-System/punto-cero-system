# System Core Grant Trust Layer Design

Fecha: 2026-11-02  
Estado: diseño complementado con implementación estructural; confianza criptográfica pendiente

## 1. Objetivo y decisión de autoridad

El Trust Layer debe asegurar que solo System Core pueda emitir una orden ejecutable y que Runtime pueda comprobar su origen e integridad sin volver a evaluar policy.

System Core resuelve hechos de identidad, organización, workspace, license y entitlement; AuthorizationEngine decide; CoreExecutionPipeline pide el grant signer después de ALLOW y audita emisión. Runtime valida firma, versión, issuer, audience, vigencia, binding y anti-replay/revocación técnica configurada; luego invoca el executor. Runtime Bridge conserva y transporta el envelope de forma opaca.

## 2. Frontera de confianza

- La clave privada de firma pertenece exclusivamente al servicio Core que emite grants.
- Runtime recibe un conjunto de claves públicas confiables mediante configuración de despliegue confiable, separado del request.
- El grant no puede elegir libremente un algoritmo, una clave confiable ni el audience esperado. Estos se comprueban contra allowlists locales del verificador.
- Bridge no analiza ni modifica claims y no decide si el grant es válido.
- La firma autentica e integra los claims emitidos; no sustituye validaciones Core previas ni vuelve a decidir permisos.

La configuración ausente o incompatible debe fallar cerrado. No se deben incluir claves por defecto, privadas o de desarrollo en código/repository, ni usar issuer/audience derivados de la solicitud.

## 3. ExecutionGrantSignature

Contrato conceptual separado que forma parte del envelope firmado:

| Campo | Propósito | Regla |
|---|---|---|
| algorithm | Identificador del algoritmo de firma acordado | Debe estar en una allowlist de Core/Runtime; no se acepta negociación controlada por el request |
| key_id | Identificador de la clave que firmó | Resuelve a una clave confiable de Core; unknown/revoked key causa rechazo |
| signature | Firma codificada del digest/envelope definido por el contrato | Se genera solo en Core y se verifica en Runtime; nunca transporta clave privada |
| signed_payload_hash | Digest de la representación canónica de los claims del grant | Runtime recalcula y exige igualdad antes o durante verificación de firma |

La forma de transporte propuesta es un campo signature con el objeto ExecutionGrantSignature. No confundir el campo exterior signature con su valor interno signature; los nombres finales deben cerrarse en el contrato del Bloque 4.

### Alcance del hash y firma

signed_payload_hash cubre la representación canónica versionada de los claims de ExecutionGrant, incluyendo como mínimo grant_id, request_id, identity/org/workspace/consumer, license/entitlement, capability, action, decision, issuer, audience, policy reference/version, issued_at, expires_at, nonce y payload binding. El material de firma debe cubrir de forma no ambigua el algoritmo, key_id y hash.

La canonicalización debe ser idéntica en TypeScript y Python, rechazar campos ambiguos/duplicados y quedar vinculada a la versión del contrato. El hash no es secreto ni cifra el grant. La autenticidad requiere verificar signature con clave confiable; comprobar solamente el hash no acredita origen Core.

El algoritmo exacto, padding/encoding y canonical JSON profile se consideran decisiones del contrato técnico pendiente. No se debe aceptar algorithm desde un grant sin compararlo contra configuración local y la versión vigente del contrato.

## 4. Emisión en System Core

Secuencia propuesta:

1. System Entry verifica autenticación y proporciona subject autenticado.
2. CoreExecutionPipeline resuelve Identity, Organization, Workspace, Membership, License, Entitlement y asignación.
3. AuthorizationEngine de Core produce la decisión única.
4. Si hay DENY o error, Core no llama al signer ni crea grant.
5. Si hay ALLOW, Core crea claims canónicos con issuer fijo, audience explícita, vida corta, request/payload binding y nonce único.
6. Core calcula signed_payload_hash sobre claims canónicos.
7. Signer usa la clave privada activa identificada por key_id y crea signature.
8. Core registra emisión y audit correlation antes de entregar/dispatchar el envelope. Si firma o audit requerido falla, no despacha.
9. Core entrega grant y request al transporte.

ExecutionGrantIssuer debe depender de una interfaz de firma inyectada o delegar al servicio signer del Core. No debe insertar claves privadas, elegir un fallback inseguro, modificar decisiones ni fabricar referencias ausentes.

## 5. Verificación en Runtime

Runtime GrantVerifier usa trust config externa al request: issuer(s), audience local, grant versions, algoritmos admitidos, map key_id→public key y fuentes de replay/revocación si están habilitadas.

Orden de verificación:

1. Parsear el envelope estrictamente y comprobar versión/shape.
2. Rechazar issuer/audience/algoritmo/key_id no permitidos.
3. Canonicalizar claims con el perfil exacto indicado por versión.
4. Recalcular signed_payload_hash y comparar en tiempo constante cuando corresponda.
5. Verificar signature con la public key asociada a key_id.
6. Validar issued_at/expires_at, ventana máxima y tolerancia de reloj acordadas.
7. Comparar request_id, identidad, organización, workspace, consumer, capability, action y digest de payload entre request y grant; el body no puede ampliar los claims firmados.
8. Comprobar nonce/grant_id no consumido y revocación según una fuente configurada.
9. Rechazar antes del executor ante cualquier fallo y registrar rechazo técnico. Solo tras éxito de todas las verificaciones llama al executor.

El resultado del verifier es una validación técnica, no ALLOW de policy. No consulta roles, membership, licencias, entitlements, capability catalog ni AuthorizationEngine.

## 6. Bridge

Bridge transporta RuntimeRequest y ExecutionGrantSignature/ExecutionGrant como contenido opaco, preservando bytes/campos del envelope canónico. Puede validar tamaño, Content-Type, versión externa y límites de transporte. No recalcula hashes, no verifica firma, no inspecciona issuer/audience/consumer/capability y no elimina campos desconocidos de la firma sin una regla versionada.

BridgeResponse debe distinguir errores de transporte. Un ACK de Bridge no significa grant validado ni ejecución exitosa.

## 7. Ciclo de vida y operaciones de claves

- Core audita grant_id, request_id, issuer, audience, key_id, algoritmo/versión, decisión de origen y timestamps sin registrar claves o payload sensible.
- Runtime audita key_id/grant_id, resultado técnico y ejecución correlacionada.
- La rotación publica nuevas claves públicas antes de que Core empiece a firmar con la nueva key_id; se define el periodo de coexistencia.
- La revocación de una clave comprometida debe impedir nuevas verificaciones con esa key_id; definir cache, latencia y comportamiento fail-closed.
- Grants de vida corta y nonce/grant_id únicos reducen replay. La deduplicación debe ser atómica para solicitudes concurrentes.
- No existe actualmente key store, trust config, replay store ni revocation provider operativo; no se sustituyen por keys de ejemplo.

## 8. Fallos y amenazas

| Condición | Resultado |
|---|---|
| Core signer/key no disponible | No entregar grant ni dispatch |
| Firma/hash inválido | Runtime rechaza antes del executor |
| Issuer, audience, algoritmo, key_id o versión no confiables | Rechazo técnico |
| Payload/request alterado | Binding inválido; no ejecutar |
| Expirado, nonce repetido o grant revocado | Rechazo técnico |
| Runtime/Bridge no disponible o timeout ambiguo | No afirmar éxito; correlacionar y reconciliar por request/grant id |
| Audit de emisión requerida falla | Core no entrega grant |
| Trust config/replay check requerido no disponible | Fail closed |

No se consideran controles suficientes: issuer escrito en texto, hash sin firma, HMAC/secret compartido entre Core y Runtime si el objetivo es separar autoridad, audience tomado del request, ni una respuesta Bridge success sin ejecución comprobada.

## 9. Estado actual y bloqueos

La implementación de esta fase prepara la emisión y verificación estructural, pero todavía no establece una relación criptográfica de confianza:

- CoreGrantIssuer acepta solo decisiones ALLOW con contexto Core resuelto, exige audience y TTL explícitos, y crea un ExecutionGrant v2 con firma null. No inventa claves ni firma.
- CoreExecutionPipeline invoca el issuer después de AuthorizationEngine ALLOW, registra execution-grant-prepared y devuelve el grant preparado. No despacha al Runtime ni al Bridge.
- Runtime GrantVerifier valida estructura v2, issuer, audience, expiración, binding de request/payload y forma de la metadata de firma. La verificación confiable devuelve rechazo hasta que exista verificación criptográfica.
- GrantExecutionRuntime continúa fail-closed: sin firma verificada, no invoca el executor.
- AuthorizationRuntime sigue conservado como trayectoria legacy; no se elimina en esta etapa.
- Los providers actuales siguen siendo configurados en memoria y no hay System Entry productivo, persistencia de gobierno, signer, trust-key configuration, replay/revocation store ni host de despacho.

ExecutionGrantSignature queda definido con algorithm, key_id, signature y signed_payload_hash. Estos campos describen el contrato futuro; metadata presente no equivale a una firma validada. Tampoco se afirma una ejecución Runtime o E2E real.

## 10. Siguiente paso

Antes de permitir ejecución protegida deben implementarse y validarse la canonicalización versionada del grant, el signer de Core, la verificación criptográfica en Runtime y la distribución confiable de claves. Después se requieren controles de replay/revocación y el composition root que conecte pipeline, Bridge y Runtime. La integración debe conservar el rechazo fail-closed hasta que todos esos controles operen.
