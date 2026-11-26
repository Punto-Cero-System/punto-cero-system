# System Core Identity, Workspace & License Design

## Alcance y estado

Diseño basado en auditoría de solo lectura. No se implementó código, no se modificaron certificaciones ni consumidores y no se usaron valores `default` para representar identidades, organizaciones, workspaces o licencias reales.

## 1. Hallazgos de la auditoría

### Identity

- **No existe una fuente real conectada de identidad.** `packages/context-engine/src/models/Identity.ts` define `IdentityUniversal` y un factory de estructura; no autentica, persiste ni consulta identidades. El README del paquete dice que no tiene autenticación, sesiones ni persistencia.
- `packages/system-runtime/.../identity/IdentityRuntime` es un registro in-memory e inmutable que permite registrar referencias y afirmar si están habilitadas. No autentica ni consulta un proveedor; su registro inicia vacío.
- `packages/runtime-contracts` define `RuntimeIdentity(identity_reference, state, verified)`, que es el resultado/referencia de runtime, no un Identity Provider.
- `packages/contracts/types/identity.ts` contiene fragmentos de texto entre comillas y marcadores como `%type%`, no interfaces TypeScript utilizables para una integración real.
- `UniversalAdapter`/`AdapterRuntimeMapper` asigna actualmente `identity_reference = consumerId`. Un consumidor (aplicación L2) no es el usuario/principal que solicita una operación.
- `ContextEngine.DefaultResolver` emite identidad y otros datos literales `default`; no debe conectarse a decisiones reales.

### Organization y Workspace

- `OrganizationContext` y `WorkspaceContext` son modelos de referencia. `createUniversalContext` valida presencia/forma; no provisiona ni resuelve registros.
- `System Runtime ContextRuntime` compone Consumer e Identity ya resueltos; no incluye una resolución de organización/workspace ni un provider persistente.
- `packages/system-multi-tenant` tiene modelos Tenant y `TenantManagerDefault`, pero no es un Workspace Provider. Su implementación default devuelve una identidad fija (`s11-universal`), una autorización fija (`s12-hard-constraint`) y timestamps nuevos aunque no exista un registro real; no debe usarse como evidencia/provisioning.
- `apps/portal` es UI fundacional. Su README excluye autenticación, sesiones, usuarios, permisos, workspaces y licencias.

### Licensing

- `LicensingEngine` en `packages/consumer-registry/src/licensing` solo evalúa un mapa in-memory provisionado con `setLicense()`. No encontré llamadas productivas a `setLicense()` ni almacenamiento/consulta de licencias en ese flujo.
- `LicensePlan` se asocia a `consumerId`, estado y lista de capabilities; no define organización/workspace titular, vigencia efectiva ni fuente de aprobación.
- `packages/system-commercial` tiene `SystemLicense`, `SystemPlan`, `LicenseManager` y `CommercialManager` (interfaces/modelos). No encontré una clase operativa que emita o persista licencias. `SystemLicense` hoy se enlaza a consumer/plan, no a organization/workspace.
- `LicenseContext` declara una referencia; explícitamente no implementa licencia comercial.
- Licensing responde si existe entitlement comercial; Authorization debe decidir si una identidad con una relación válida puede ejecutar la acción en ese contexto. Son decisiones distintas.

### Contratos, Adapter y Runtime

- `RuntimeRequest` requiere request, consumer, identidad, capability, acción, payload, timestamp y versión. No representa organization/workspace/license/grant.
- `RuntimeContext` tiene tenant/workspace/organization/environment, pero no license reference ni un grant de autorización verificable.
- UniversalAdapter crea un registry local y valida contexto por presencia de `contextId`. No es provider ni composition root.
- `packages/core-client` declara que es cliente futuro hacia Core L1; `InternalCommunication` está documentada como simulación y devuelve `success: true` con resultado null. No es una conexión a proveedores.
- Python `CoreRuntime` contiene Identity, Context, Authorization y Capability propios, con registros vacíos. Si TypeScript Core decide Authorization y Python vuelve a llamar su `AuthorizationRuntime`, existirían dos autoridades.

## 2. Respuestas por dominio

### Identity

1. **Modelo real actual:** no. Hay modelos de referencia y un registro de afirmación in-memory; no hay identidad autenticada y provisionada.
2. **Ubicación:** Identity Provider/Identity Directory debe pertenecer al System Core. Un proveedor externo de autenticación puede acreditar una sesión; Core valida issuer/subject, los mapea a un `identity_id` estable y gobierna estado y relaciones. Los consumidores nunca asignan `identity_id`.
3. **Contrato mínimo Core:** `ResolveIdentityRequest { request_id, credential_or_session_assertion }`; `ResolvedIdentity { identity_id, issuer, subject_ref, state, authenticated_at, assurance_level }`. Nunca guardar ni registrar secretos en logs. Para servicios internos, usar credenciales de servicio con identidad propia, no `consumer_id` como usuario.
4. **Resolución:** verificar la evidencia del proveedor confiable, resolver el sujeto externo a un ID Core estable, revisar estado vigente y devolver la determinación más una referencia de auditoría. Organización/membresía se resuelve separadamente.
5. **Fallo:** sin credencial/assertion, issuer no confiable, sujeto desconocido, mapeo ambiguo o identidad inactiva → DENY/REJECT con causa y audit; no crear automáticamente una identidad, no continuar al Runtime.

### Organization y Workspace

1. **Modelos reales actuales:** existen estructuras de Organization/Workspace/Tenant, sin un store/provisioner conectado. Tenant no equivale a workspace.
2. **Quién crea:** el Core provisiona organizations y workspaces mediante administración gobernada. Un usuario/organización puede solicitar su creación, pero Core valida autoridad, crea IDs y mantiene estados/relaciones. Un consumer L2 no crea ni se autoasigna a un workspace.
3. **Pertenencia:** son recursos de System Core/tenancy; los consumidores los referencian. El workspace siempre pertenece a una organización y su uso requiere membresía/autorización de la identidad.
4. **Runtime mínimo:** IDs opacos de organization y workspace, vínculo validado entre ambos, estado, environment y un grant de Core que limite la ejecución a esos IDs. No enviar perfil/PII innecesarios.

### Licensing

1. **Ubicación:** provisioning y ciclo de vida en System Commercial (`system-commercial`) bajo aprobación administrativa/comercial del Core. `LicensingEngine` en Consumer Registry permanece como evaluador de entitlement; no emite licencias.
2. **Asignación:** un flujo gobernado crea/renueva/suspende una licencia para un sujeto explícito (recomendado organization o workspace), referencia plan, período efectivo, estado y entitlements. La asignación genera audit. Sin aprobación/provisioning persistido no hay licencia utilizable.
3. **Validación:** resolver la licencia vigente aplicable al organization/workspace, comprobar estado/período y que su entitlement contenga la capability declarada en el catálogo Core. La licencia no sustituye Authorization.
4. **Conceptos distintos:**

| Entidad | Qué representa | Relación gobernada |
|---|---|---|
| Usuario | Persona/principal que presenta una sesión | Core Identity Provider resuelve y autentica |
| Organización | Entidad/tenant que agrupa recursos | Core la provisiona; identidad requiere membresía |
| Workspace | Espacio operativo dentro de organización | Core lo provisiona; pertenece a una organización |
| Licencia | Entitlement comercial sujeto a plan/estado/vigencia | Se asigna a organization/workspace según scope aprobado |
| Capability | Operación declarada en catálogo Core | Core la resuelve; licencia puede incluirla; autorización decide quién la ejecuta |

## 3. Autoridad única del Core

### System Core decide

- identidad autenticada y estado;
- pertenencia de identidad a organization y workspace;
- provisioning y estado de organization/workspace;
- plan y licencia efectiva, scope y entitlements;
- existencia/estado de capability en el catálogo;
- decisión final Authorization considerando principal, relaciones, contexto y política;
- grant de ejecución limitado a request, capability, organization, workspace y ventana de validez.

### System Runtime ejecuta

- recibe un grant auténtico del Core unido al request;
- verifica integridad, issuer, audience, expiración, correlación y no-replay;
- ejecuta la instrucción dentro de ese grant y reporta resultado/telemetría;
- no autentica usuario, resuelve membresías, provisiona workspaces/licencias ni recalcula Authorization o Licensing.

El Runtime puede rechazar un grant inválido o expirado por seguridad de transporte, pero no emitir un segundo permiso de negocio. La respuesta conserva request/grant references y estado de ejecución.

### Responsabilidades prohibidas en verticales

Legal, Medical, One, Business y System AI no pueden crear identidades Core, asignar roles globales, crear organizaciones/workspaces fuera de provisioning Core, emitir licencias, incluirse capabilities en una licencia, ni sobreescribir la decisión/grant. Una vertical puede pedir una capability neutral y ejecutar lógica propia solo después del grant válido del Core.

## 4. Arquitectura propuesta

```text
Usuario / identidad de servicio
  → System Entry (sesión/credencial del proveedor confiable)
  → Core Identity Provider (principal Core)
  → Core Organization & Workspace Registry (membresía y scope)
  → License Provisioning / Entitlement Store (System Commercial)
  → Capability Catalog + LicensingEngine
  → Core AuthorizationEngine (única decisión final)
  → Core Execution Grant firmado y acotado
  → RuntimeBridge neutral
  → System Runtime Python verifica grant y ejecuta
  → RuntimeResponse + evidencia de audit
```

Core mantiene la fuente autoritativa y el Runtime recibe un grant verificable. El Bridge solo transporta contrato/grant; no contiene reglas de producto ni vuelve a autorizar.

## 5. Modelo conceptual

- **Identity:** `identity_id`, `issuer`, `subject_ref` (único por issuer), `kind` (user/service), `state`, `assurance`, timestamps.
- **Organization:** `organization_id`, `state`, metadata neutral, timestamps.
- **Membership:** `identity_id`, `organization_id`, `state`, roles/referencias a policy; no capabilities verticales embebidas.
- **Workspace:** `workspace_id`, `organization_id`, `environment`, `state`, timestamps.
- **Workspace membership/binding:** identity/organization/workspace y estado; sujeto a Authorization Core.
- **License:** `license_id`, `subject_type`, `subject_id`, `plan_id`, `state`, `valid_from`, `valid_until`, `entitlements[]`, source/approval reference, timestamps.
- **Capability:** `capability_reference`, versión, estado y clasificación neutral en catálogo Core.
- **Execution grant:** `grant_id`, `request_id`, `identity_id`, `organization_id`, `workspace_id`, `license_id`, `capability_reference`, `action`, `decision`, `policy_version`, `issued_at`, `expires_at`, `audience`, `nonce`/anti-replay reference, audit reference.

Pseudónimos y referencias se minimizan; email, credenciales y datos verticales no forman parte del grant.

## 6. Dependencias

- Un proveedor de autenticación confiable (externo o System-owned) y mapeo Core issuer/subject→identity.
- Identity Directory y storage con lifecycle/revocación.
- Organization/Workspace Registry y flujo administrativo de provisioning.
- System Commercial operativo: planes, cuentas/subscriptions, emisión/revocación de licencias y entitlement store.
- Capability catalog gobernado por Core.
- AuthorizationEngine como única autoridad de decisión y policy source.
- Contrato compartido TypeScript/Python para `CoreExecutionGrant` y `RuntimeExecutionRequest/Response`.
- RuntimeBridge con identidad servicio-a-servicio, verificación de grant, expiración, audiencia, correlación, no-replay, límites de tamaño y audit.
- Composition root del Core que instancia stores/providers y motores compartidos; el repo no contiene actualmente este host real.

## 7. Riesgos

- **Doble Authorization:** `AuthorizationEngine` TypeScript y `AuthorizationRuntime` Python existen a la vez. La decisión debe ser única; se recomienda Core TypeScript emite el grant y Python verifica/ejecuta, sin recalcular permisos.
- **Confundir estructura con evidencia:** IDs, factories, `verified` boolean o context defaults no autentican/provisionan.
- **Licencia sin scope correcto:** LicensePlan actual se asocia a consumer; requiere aclarar titular organization/workspace y entitlements antes de evolucionar su contrato.
- **Aislamiento/tenant leakage:** cada grant debe vincular identidad, organización, workspace y request; referencias cruzadas se rechazan.
- **Revocación/expiración:** grants cortos y licencia/identidad revocadas deben bloquear nuevos dispatches; política de in-flight requests debe definirse.
- **Replay/forgery:** boolean `authorized: true` por sí solo no es evidencia; Runtime necesita grant autenticado y ligado al audience/request.
- **Provisioning sin audit/aprobación:** el estado debe depender de un flujo de gobierno, no de defaults o auto-creación.
- **Core Commercial interfaces:** existen interfaces, pero no implementaciones/persistencia operativas observadas.

## 8. Orden recomendado de implementación

1. Aprobar autoridad única: Core emite identidad/contexto/licencia/decisión; Runtime verifica grant y ejecuta, sin segunda Authorization.
2. Definir scopes/ownership: identidad, organization membership, workspace parent/estado y sujeto de licencia (organization o workspace).
3. Definir contratos versionados IdentityResolution, OrganizationMembership, WorkspaceResolution, LicenseEntitlement y CoreExecutionGrant en contratos compartidos TS/Python.
4. Implementar y provisionar Identity Provider/Directory y vinculación de sujetos confiables; sin credenciales reales no habilitar decisiones.
5. Implementar Organization/Workspace Provider Core-owned y auditado.
6. Implementar License Provisioning en System Commercial con persistencia/approval/lifecycle; conectar LicensingEngine como evaluador read-only de entitlements.
7. Conectar Capability Catalog y el único AuthorizationEngine a los datos resueltos; emitir grant fail-closed.
8. Modificar RuntimeBridge/System Runtime para verificar grant y ejecutar solo; eliminar decisión business-specific o autorización duplicada.
9. Crear el Core composition root/pipeline y hacer UniversalAdapter una frontera de request, nunca autoridad.
10. Ejecutar pruebas negativas/positivas con proveedores provisionados reales; solo después documentar evidencia y reconsiderar certification.

## 9. Módulos y archivos candidatos después de aprobar

### Módulos nuevos

- Core Identity Provider/Directory adapter y store (ubicación bajo módulo Core Identity por aprobar).
- Core Organization/Workspace Provider y membership store, probablemente evolucionando `system-multi-tenant`.
- License Provisioning implementation/entitlement repository bajo `system-commercial`.
- Core Execution Grant contract/signature verifier compartido TS/Python.
- Composition root/Core execution pipeline fuera de UniversalAdapter.

### Módulos existentes que evolucionarían

- `packages/contracts/types/identity.ts`: reemplazar estructura textual/marcadores por contratos válidos si este sigue siendo el contrato público apropiado.
- `packages/runtime-contracts/typescript/models.ts`, `python/models.py`, `schemas/*`: incorporar refs de scope/grant y respuestas consistentes.
- `packages/context-engine/src/models/{Identity,OrganizationContext,WorkspaceContext,LicenseContext,UniversalContext}.ts`: conservar modelos de contexto, enlazados a providers reales y sin defaults.
- `packages/system-multi-tenant/services/TenantManager.ts`: retirar el default que inventa tenant activo; conectar reads/provisioning gobernado y definir Workspace.
- `packages/system-commercial/{models,SystemLicense.ts,services/LicenseManager.ts,services/CommercialManager.ts}`: asignar scope y persistencia/aprobación; implementar interfaces.
- `packages/consumer-registry/src/licensing/{LicensePlan.ts,LicensingEngine.ts}`: evaluar snapshot/entitlement provisionado con scope correcto, sin emitir licencias.
- `packages/consumer-registry/src/authorization/AuthorizationEngine.ts`: consumir principal, membership/context y capabilities del Core; mantener única autoridad.
- `packages/universal-adapter/src/transport/AdapterRuntimeMapper.ts` y `adapter.ts`: dejar de derivar identity de consumer y delegar al System Entry/Core; no mantener motores/registro privado.
- `packages/runtime-bridge/src/transports/*` y `packages/system-runtime/src/system_runtime/*`: verificar grant y ejecutar sin nueva decisión de Authorization/Licensing.
- Composition root/host, actualmente no existente.

## Archivos que no deben tocarse

No modificar código ni certificaciones de Punto Cero Legal, Medical, One, Business o System AI. No crear lógica vertical en ningún provider del Core. No modificar certification durante esta fase de diseño.

## Siguiente paso tras aprobar

Aprobar el modelo de autoridad única, titular de licencia (organization o workspace), fuente/issuer de identidad y flujo de provisioning de workspace. Luego elaborar contratos de provider/grant para revisión; implementar Identity/Workspace/License providers gobernados antes de conectar CoreExecutionPipeline. Mantener fail-closed mientras falten registros reales.
