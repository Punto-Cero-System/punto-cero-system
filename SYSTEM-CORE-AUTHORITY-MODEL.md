# System Core Authority Model

## Alcance y estado

Diseño basado en auditoría de solo lectura. No se modificó código, configuración, certificaciones ni archivos de consumidores. No se crearon identidades/licencias/grants simulados.

## Hallazgos de la auditoría

- No existe contrato `ExecutionGrant`, `grant_id`, firma, emisor de autorización o verificador de grant en los paquetes auditados.
- `AuthorizationEngine` TypeScript existe en Consumer Registry; evalúa consumer registrado, contexto no vacío, identidad no vacía y capability declarada. Aún no produce un grant de ejecución firmado.
- `CoreRuntime` Python incluye `AuthorizationRuntime` como determinador propio, además de Gateway, Identity, Context y Capability. Si se invoca después de una autorización TypeScript, habría una segunda decisión.
- `RuntimeRequest`/`RuntimeResponse` representan datos/determinaciones Runtime, no una autorización verificable. `BridgeRequest` solo exige versión, request ID, execution reference y payload; `BridgeResponse` solo devuelve éxito/estado/error.
- El transporte de producción del Bridge valida ruta, rate limit, header `X-Contract-Version`, tamaño/JSON, campos BridgeRequest y TLS cuando se configura. No valida issuer, firma, expiración, audiencia o vinculación de una autorización Core.
- Identity, Workspace y License siguen siendo referencias/modelos o registros in-memory; no hay providers reales conectados. `SystemLicense` actual se relaciona con consumer/plan; `LicensePlan` se evalúa con un mapa local.
- UniversalAdapter construye su propio registry/AuthEngine y el mapper deriva `identity_reference` de `consumerId`; no es una autoridad ni una fuente confiable de identidad.
- `core-client` y `apps/portal` son fundaciones sin autenticación, sesión o comunicación real.

## 1. Execution Authority

### Autoridad final

**System Core debe emitir la única decisión de autorización final.** La propuesta es que el servicio de autorización del pipeline Core sea la autoridad lógica; el `AuthorizationEngine` TypeScript puede ser su implementación inicial después de evolucionar sus entradas para exigir determinaciones reales de Identity, Organization, Workspace, License y Capability. El motor `AuthorizationRuntime` Python no debe volver a evaluar permisos sobre la misma solicitud.

Esta designación es de diseño, no estado ya implementado: el motor TypeScript actual solo comprueba consumer, existencia de contexto/identidad y capability declarada. No basta por sí solo para conceder acceso de producción.

### Quién crea el permiso

Solo el Core crea el `ExecutionGrant`, después de resolver todas las dependencias y emitir `ALLOW`. El Runtime no crea, amplía ni renueva grants. Bridge tampoco decide; transporta el grant unido a su request.

### Contenido mínimo del permiso

El grant vincula la decisión a una solicitud y a un ámbito de ejecución inmutable. Como mínimo porta grant/request IDs, identity, organization, workspace, consumer, capability, action, license/entitlement reference, decisión, emisor, audiencia Runtime, policy/versiones, emisión y expiración, nonce/anti-replay y firma.

### Validación del origen Core

El Core firma una representación canónica del grant con una clave de firma protegida. Runtime valida la firma con una clave pública de confianza configurada fuera del payload; también verifica `issued_by`, `audience`, versión, `exp`, `request_id`, `action`, `capability` y referencias de scope contra el request recibido, además de no-replay. Una falla de integridad, caducidad o binding detiene la ejecución. Esta validación acredita origen/integridad; **no vuelve a decidir permisos**.

La revocación ocurre en Core. Para reducir permisos residuales se recomienda TTL corto del grant y una versión/epoch revocable o consulta de estado de revocación gobernada, sin reevaluar la política en Runtime.

## 2. Identity Authority

- La identidad global vive en un **Core Identity Provider/Directory**. Un proveedor de autenticación confiable acredita una sesión; Core valida issuer/subject y los vincula a un `identity_reference` estable de System.
- Una identidad es el principal autenticado (persona o servicio), su estado y su referencia de origen confiable. No es consumer, organization, workspace, rol ni capability.
- Una vertical no crea identidades globales ni decide autenticación. Puede mantener perfiles de dominio asociados a una referencia Core, bajo sus reglas de producto y sin sustituirla.
- Legal, Medical, Business y One identifican a la misma persona con el mismo `identity_reference` Core cuando corresponda. Las credenciales externas se mapean por issuer/subject; no se comparten secretos entre verticales.
- La solicitud sin evidencia, con issuer no confiable, identidad desconocida/ambigua o identidad inactiva se rechaza antes de Runtime. No se deriva identidad desde `consumer_reference` ni se usa un `default`.

## 3. Workspace Authority

- System Core, mediante provisioning administrativo gobernado, crea organizaciones y workspaces, asigna IDs y estados, y mantiene el vínculo workspace→organization.
- Una vertical no crea workspaces Core ni se autoasigna una organización. Puede solicitar su creación o proveer un workspace de dominio solo como recurso interno, sujeto a una referencia Core aprobada.
- Cada solicitud resuelve organización y workspace explícitos; Core valida que el workspace pertenece a esa organización y que la identidad tiene una relación habilitada.
- El contexto entre verticales se comparte mediante referencias universales y grants de alcance mínimo. Datos internos de una vertical no se exponen por compartir el workspace; cada capability conserva sus límites de datos.
- Runtime recibe organization/workspace references y su binding dentro del grant. No inventa ni resuelve pertenencia.

## 4. Licensing Authority

- Una licencia pertenece a una cuenta/organización provisionada por Core/Commercial; puede limitarse adicionalmente a un workspace. No debe pertenecer al usuario como fuente principal de entitlement. El usuario actúa dentro del scope licenciado.
- `System Commercial` es la ubicación lógica para catálogo de planes, emisión, vigencia, suspensión, renovación y revocación. Debe existir aprobación y persistencia antes de que `LicensingEngine` evalúe el entitlement.
- El Core asigna capabilities a un plan/entitlement mediante configuración gobernada del catálogo. Una vertical no agrega capabilities a su licencia ni modifica su estado.
- Ante cada request, Core obtiene la licencia vigente aplicable al organization/workspace y valida estado, vigencia y que el entitlement incluya la capability del catálogo. Licensing no concede acceso al usuario: Authorization todavía decide si ese principal puede ejecutar la acción en ese contexto.
- La revocación se realiza en la fuente comercial; Core deja de emitir grants y reduce vigencia de grants ya emitidos según la política de TTL/revocación.

## 5. Runtime Boundary

System Runtime puede:

- ejecutar una instrucción contenida dentro de un grant auténtico y vigente;
- comprobar integridad criptográfica, expiración, audiencia, correlación, anti-replay y schema;
- registrar resultados de ejecución y devolver estados/evidencia técnica;
- rechazar requests malformados, fuera de scope o con grant inválido.

System Runtime no puede:

- resolver/autenticar usuarios ni crear identidades;
- crear organizaciones/workspaces o asignar membresías;
- emitir, asignar o revocar licencias;
- agregar o modificar capabilities/entitlements;
- recalcular Authorization/Licensing ni ampliar la decisión emitida por Core.

RuntimeBridge solo mueve contratos y grant entre Core y Runtime. Sus controles de versión, tasa, tamaño y TLS son controles de transporte, no autorización de negocio.

## 6. Arquitectura final propuesta

```text
Usuario / identidad de servicio
  ↓
Core Identity Provider (autenticación y referencia estable)
  ↓
Core Organization & Workspace Resolver (pertenencia y scope)
  ↓
Core License Provisioning / Entitlement Lookup
  ↓
Core Capability Catalog / Resolution
  ↓
Único Authorization Engine de System Core
  ↓
Core Execution Grant firmado y ligado al request
  ↓
Runtime Bridge neutral (transporte)
  ↓
System Runtime Python (verifica grant; ejecuta; registra resultado)
  ↓
Response + evidencia de ejecución
```

Solo Core lee políticas y decide. El Runtime verifica el mandato emitido y ejecuta dentro de él.

## 7. Contrato conceptual Execution Grant

```text
ExecutionGrant {
  contract_version: string
  grant_id: string                 // único, no reutilizable
  request_id: string               // binding a la solicitud original
  identity_reference: string       // principal Core autenticado
  organization_reference: string   // organización gobernada
  workspace_reference: string      // workspace de esa organización
  consumer_reference: string       // aplicación/consumer que presenta la petición
  license_reference: string        // entitlement vigente usado en la decisión
  capability: string               // referencia del catálogo Core
  action: string                   // acción exacta autorizada
  decision: "ALLOW"                // solo los grants permitidos llegan a Runtime
  issued_by: string                 // identidad del servicio de autorización Core
  audience: string                  // Runtime/service destinatario
  policy_version: string            // versión de política que emitió la decisión
  issued_at: string                 // instante UTC
  expiration: string                // expiración corta, UTC
  nonce: string                     // protección anti-replay
  signature_algorithm: string
  key_id: string                    // referencia de clave pública confiable
  signature: string                 // firma de todos los campos anteriores excepto signature
}
```

El Runtime compara `request_id`, consumer, workspace, capability y action del grant con el body ejecutable. No acepta campos del body que amplíen los del grant. La firma cubre una serialización canónica/versionada; la clave privada nunca viaja con el request.

## 8. Responsabilidades por capa

| Capa | Responsabilidad | No puede hacer |
|---|---|---|
| System Core | Mantener autoridades Identity/Organization/Workspace/License/Capability; resolver contexto; emitir una decisión Authorization única y grant firmado; auditar provisioning y decisiones | Ejecutar lógica interna de vertical o enviar grants sin determinaciones válidas |
| System AI | Comprender solicitudes, ayudar a navegar capacidades, explicar estados y recomendar acciones a Core | Autenticar, provisionar, asignar licencias/capabilities, emitir ALLOW o firmar grants |
| Runtime Bridge | Transportar requests/grants versionados y respuestas entre Core y Runtime; aplicar controles de transporte | Autorizar, licenciar, modificar identidad/scope o reglas verticales |
| System Runtime Python | Verificar origen/integridad/binding del grant, ejecutar la instrucción autorizada, registrar resultado y responder | Resolver identidad, provisionar workspace/licencia, modificar capabilities o volver a decidir permisos |
| Verticales (Legal/Medical/One/Business) | Solicitar capabilities Core con contexto y referencias; ejecutar lógica propia tras respuesta/grant válido | Crear identidad Core, autoasignarse workspace/entitlement, emitir grants, saltar Core o alterar el resultado de autorización |

## 9. Riesgos

- **Doble autorización:** dos motores pueden emitir decisiones contradictorias o convertir un rechazo en permiso. El contrato/pipeline debe tener un solo emisor; Python Runtime queda como verificador de grant y ejecutor.
- **Identidades duplicadas:** IDs locales de vertical no deben convertirse automáticamente en IDs Core. Requiere mapping único issuer/subject y manejo gobernado de enlace/desenlace.
- **Licencias inconsistentes:** el modelo actual liga licencias a consumer mientras se propone scope organizacional/workspace. Se necesita definir si hay dos niveles (derecho del consumer L2 a integrarse y entitlement de la organización) y cómo se intersectan; ninguna capa puede ignorar un DENY.
- **Bypass del Core:** endpoints directos Runtime, grants copiados, request/body diferente o falta de validación de audiencia pueden permitir ejecución fuera de scope. Runtime debe aceptar solo grants firmados por keys configuradas y aplicar binding/anti-replay.
- **Dependencia entre verticales:** compartir identidad/workspace no concede acceso a datos entre verticales. Se requiere capability/policy y aislamiento por request; no dependencias directas entre sus stores.
- **Compromiso de llave Core:** fuga de clave privada permitiría fabricar grants. La firma debe usar key management, rotación, `key_id`, auditoría y revocación.
- **Revocación durante ejecución:** TTL, consulta de revocation epoch y comportamiento de operaciones ya iniciadas necesitan política explícita.
- **Estado actual engañoso:** headers de versión, TLS/rate limiting, campos `verified` y respuestas `success` sin grant firmado no prueban autoridad Core.

## 10. Orden recomendado de implementación

1. **Identity Provider:** definir trust issuers, subject mapping, estados, revocación y provisioning Core; fail-closed.
2. **Workspace Provider:** definir organization/membership/workspace stores, ownership, lifecycle y provisioning administrativo.
3. **License Provisioning:** definir sujeto (organization/workspace y, si aplica, consumer entitlement separado), issuance/aprobación, entitlements y revocación; conectar evaluación sin defaults.
4. **Execution Grant:** acordar contrato canónico, serialización, signing keys/rotation, audience, TTL, binding y anti-replay.
5. **Core Execution Pipeline:** componer resolvers, catálogo, Licensing y un único Authorization Engine; emitir grant solo en ALLOW.
6. **Runtime Integration:** verificar grant en Bridge/Runtime y ejecutar/registrar resultado sin segunda decisión.

## Bloqueos pendientes

- No hay Identity Provider ni Workspace Provider conectados.
- No hay licencia provisionada/persistente, y está sin decidir si el entitlement es organizacional, workspace o además consumer-level.
- No hay contrato, key management ni verificador de ExecutionGrant.
- Coexisten `AuthorizationEngine` TypeScript y `AuthorizationRuntime` Python. Debe aprobarse una autoridad única y cambiar el wiring para que solo ella decida.
- `AuthorizationEngine` TypeScript actual no consume todavía memberships, licencias, organization/workspace ni evidencia de identidad verificada.
- Runtime Bridge actual valida contrato/transporte, no grants firmados.

## Siguiente paso recomendado

Aprobar la autoridad única (Core Authorization Service emite el grant; Runtime solo lo verifica/ejecuta), el alcance principal de la licencia y el proveedor/issuer de identidad. Después diseñar y revisar el contrato versionado `ExecutionGrant` y sus reglas criptográficas. No implementar proveedores ni cambiar certificaciones hasta resolver esas decisiones.

No se modificaron Legal, Medical, One, Business ni System AI. No hubo commits ni pushes.
