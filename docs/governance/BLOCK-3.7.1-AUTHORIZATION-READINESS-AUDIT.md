# Block 3.7.1 — Authorization Runtime Readiness Audit

**Fecha:** 2026-11-04  
**Alcance:** auditoría estática de solo lectura para determinar si `PostgresAuthorizationResolver` puede ejecutar Block 3.8 contra PostgreSQL.  
**Cambios de código, contratos o migraciones:** ninguno.

## Resumen ejecutivo

**Estado del Resolver: NO LISTO.** El archivo no es TypeScript parseable: contiene bytes NUL y el parser de TypeScript informa 29 diagnósticos. `authorize()` no tiene una implementación ejecutable válida; el contenido termina en un resultado fijo `denied` con el mensaje `PostgresAuthorizationResolver not fully implemented yet`.

La integración no puede llegar de forma fiable a `AuthorizationEngine.authorizeCore()`, ni comprobar el evento de autorización en `audit_events`. También se detectó que `IdentityRepository.ts`, necesario para el flujo, tiene 97 diagnósticos de sintaxis en la verificación estática.

## 1. PostgresAuthorizationResolver

Archivo auditado: [PostgresAuthorizationResolver.ts](../../packages/consumer-registry/src/authorization/PostgresAuthorizationResolver.ts)

- **Sintaxis:** no válida. La verificación con `typescript.transpileModule` reportó 29 diagnósticos, incluido `TS1490: File appears to be binary`; el archivo contiene 21 bytes NUL.
- **Imports:** no hay imports utilizables que conecten el resolver con el engine, contratos, repositorios o auditoría. El constructor contiene `new (import(...))({} as any)`, incompatible con la construcción de una clase síncrona y no proporciona un `ConsumerRegistry`.
- **Interfaces:** el archivo comienza con una interfaz truncada y declara `PostgresAuthorizationResolverInput` de nuevo más adelante. La clase, el constructor y el método `authorize` aparecen en posiciones/scope inválidos.
- **Repositorios:** el fragmento usa `getByOrganization`, `getByWorkspaceLicenseCapability` y `getByReference`; esos métodos no existen en los repositorios auditados. Tampoco hay una cadena de resolución coherente de identidad, organización, workspace, membresías y consumidor.
- **TODO:** permanece `TODO: Implement full PostgreSQL-backed validation chain`.
- **Retornos:** el fragmento final de `authorize()` retorna siempre `{ decision: 'denied', reason: 'PostgresAuthorizationResolver not fully implemented yet' }`. Este no es un resultado de una autorización basada en datos PostgreSQL.
- **Auditoría:** no se llama a `AuditRepository.insert/query` ni se genera `event_type = authorization`.

## 2. Compatibilidad con AuthorizationEngine

Archivo auditado: [AuthorizationEngine.ts](../../packages/consumer-registry/src/authorization/AuthorizationEngine.ts)

- **Sintaxis:** sin diagnósticos del parser en la verificación estática.
- **Contrato:** `authorizeCore(input: CoreAuthorizationInput): Promise<AuthorizationEngineOutput>`.
- **Entrada requerida:** `CoreAuthorizationInput` contiene `request`, `identity`, `organization`, `workspace`, `organization_membership`, `workspace_membership`, `license`, `entitlement` y `assignment`. La solicitud requiere `request_id`, identidad, organización, workspace, consumidor, capability, `action`, `payload` y `timestamp`.
- **Salida:** `AuthorizationEngineOutput` usa `decision: 'allowed' | 'denied'`, `reason`, y opcionalmente `policyId`, `organizationMembershipReference` y `workspaceMembershipReference`. El tipo parcial del resolver declara `policy_id`, no `policyId`.
- **Validaciones incompatibles con el fragmento del resolver:** el request parcial deja `request_id` y `capability_reference` vacíos y omite consumidor, acción, payload y timestamp. La identidad usa `provider_reference`, mientras que el repositorio ofrece `user_id_core`. Las membresías parciales omiten `scope`, usan referencias vacías y roles vacíos. El engine las rechazaría antes de una decisión ALLOW.
- **Reglas:** el engine requiere una regla explícita que haga match con consumidor, capability, acción y rol. Las migraciones 001–013 no almacenan ni cargan estas reglas. `authorize()` (el camino legacy) es explícitamente fail-closed y no sustituye a `authorizeCore()`.
- **Asignación:** `ConsumerAssignment` es evidencia requerida. El fragmento la fabrica como activa en vez de resolver una asignación persistida; las migraciones 001–013 no contienen una tabla de asignaciones.

## 3. Repositories

Se revisaron las interfaces y métodos de los ocho repositorios solicitados. Los nombres disponibles no coinciden con los invocados por el fragmento del resolver.

| Repositorio | Métodos disponibles relevantes | Hallazgo para el Resolver |
|---|---|---|
| [IdentityRepository.ts](../../packages/infrastructure/postgres/src/repositories/IdentityRepository.ts) | `findByUserIdCore`, `findById`, `insertIdentity`, entre otros | No ofrece los getters invocados por el resolver. Además, el parser TypeScript reportó 97 diagnósticos: `findById` está interrumpido por otra declaración y hay código de consulta fuera de la clase. |
| [OrganizationRepository.ts](../../packages/infrastructure/postgres/src/repositories/OrganizationRepository.ts) | `findByReference`, `findByOwner` | No tiene `getBy...`; no se conecta desde el resolver. |
| [WorkspaceRepository.ts](../../packages/infrastructure/postgres/src/repositories/WorkspaceRepository.ts) | `findByReference`, `findByOrganization` | No tiene `getBy...`; no se conecta desde el resolver. |
| [MembershipRepository.ts](../../packages/infrastructure/postgres/src/repositories/MembershipRepository.ts) | `findByIdentityAndOrganization`, `findByIdentityAndWorkspace` | Puede buscar ambas membresías, pero el resolver no las usa para producir las dos evidencias tipadas requeridas. |
| [LicenseRepository.ts](../../packages/infrastructure/postgres/src/repositories/LicenseRepository.ts) | `findByOrganization`, `findByReference` | No implementa `getByOrganization`. |
| [EntitlementRepository.ts](../../packages/infrastructure/postgres/src/repositories/EntitlementRepository.ts) | `findByWorkspaceAndCapability`, `findByReference` | No implementa `getByWorkspaceLicenseCapability`; su búsqueda por workspace/capability no toma license como filtro. |
| [ConsumerRepository.ts](../../packages/infrastructure/postgres/src/repositories/ConsumerRepository.ts) | `findByConsumerId`, `findById` | No implementa `getByReference`; el modelo expone `consumer_id`, no `consumer_reference`. |
| [AuditRepository.ts](../../packages/infrastructure/postgres/src/repositories/AuditRepository.ts) | `insert`, `query` | Tiene operaciones de persistencia, pero no es invocado; no hay inserción de evento de autorización en el flujo auditado. |

La verificación del parser encontró 0 diagnósticos en Organization, Workspace, Membership, License, Entitlement, Consumer y Audit repositories; los 97 diagnósticos corresponden a IdentityRepository.

## 4. Comparación con migraciones PostgreSQL 001–013

Las migraciones definen las tablas y columnas persistidas, pero no hacen ejecutable el resolver ni cubren toda la evidencia exigida por el engine.

| Migración | Tabla / campos relevantes | Comparación con el flujo |
|---|---|---|
| 001 | `identities`: `id UUID`, `user_id_core VARCHAR(64)`, `status`, `legacy_ids JSONB` | La clave de identidad del repositorio es `user_id_core`; no existe columna `provider_reference` en esta tabla. |
| 002 | `identity_providers`: `user_id_core` FK a identidades, `provider`, `provider_user_id` | Existe vínculo de proveedor, pero no está usado por el resolver parcial. |
| 003 | `identity_mappings`: sistema/ID de origen y `user_id_core` FK | No está usado por el resolver parcial. |
| 004 | `organizations`: referencia `VARCHAR(128)`, estado, `owner_reference VARCHAR(128)` | No hay FK de `owner_reference` a identidad. |
| 005 | `workspaces`: referencia y `organization_reference` FK a organizaciones | Soporta la relación workspace-organización. |
| 006 | `memberships`: referencias de identidad, organización y workspace; `scope`, `role_references JSONB`, estado y vigencia | Puede almacenar membership de organización y workspace, pero el resolver no selecciona ambas ni proporciona scope/roles/referencias válidas al engine. |
| 007 | `licenses`: organización FK, `capability_references JSONB`, límites y vigencia | Almacena la licencia y capabilities; el resolver no tiene un método repository compatible en su llamada `getByOrganization`. |
| 008 | `entitlements`: workspace y license FKs, capability, estado y vigencia | Relación compatible a nivel esquema; el método invocado por el resolver no existe. |
| 009 | `consumers`: `consumer_id VARCHAR(128)`, estado y `capabilities JSONB` | La columna se llama `consumer_id`, no `consumer_reference`; el método disponible es `findByConsumerId`. |
| 010 | `grants`: `grant_id`, `consumer_reference`, `decision`, `policy_id UUID` | No hay código del resolver que persista un grant. La tabla no define asignaciones ni reglas de política. |
| 011 | `audit_events`: `event_type VARCHAR(64)`, `aggregate_id UUID` FK a `identities(id)`, referencias, fuente y metadata | Puede almacenar `authorization`, pero no se emite evento desde el resolver parcial; el `aggregate_id` requiere el UUID interno de identidad. |
| 012 | `system_context`: FK UUID a `identities(id)` y referencias de organización, workspace y licencia | Contexto persistido; no define asignación de consumer ni regla de autorización. |
| 013 | `system_sessions`: `identity_id UUID` FK a `identities(id)` y tiempos de sesión | No define asignación de consumer ni regla de autorización. |

**Faltantes de esquema para la evidencia requerida:** no hay tabla de asignación de consumer ni tabla de reglas de autorización. Las políticas deben provenir de una fuente/configuración explícita que alimente el engine; el resolver no muestra esa integración. La auditoría puede almacenarse en `audit_events`, pero el código no crea el evento ni resuelve el UUID `aggregate_id` requerido.

## Riesgo para Block 3.8

**Crítico — no ejecutar certificación runtime todavía.** No se puede importar/parsear el resolver ni IdentityRepository; aun si se ignoraran esos errores, las llamadas no corresponden a las APIs reales, el input construido no satisface el contrato del engine, no existe fuente de asignación/políticas y no se escribe el evento de auditoría. Una prueba contra estos archivos no certificaría de forma válida los cinco casos solicitados.

## Archivos afectados / revisados

- **Hallazgos bloqueantes:** [PostgresAuthorizationResolver.ts](../../packages/consumer-registry/src/authorization/PostgresAuthorizationResolver.ts), [IdentityRepository.ts](../../packages/infrastructure/postgres/src/repositories/IdentityRepository.ts).
- **Contrato de integración auditado:** [AuthorizationEngine.ts](../../packages/consumer-registry/src/authorization/AuthorizationEngine.ts).
- **Repositories comparados:** [OrganizationRepository.ts](../../packages/infrastructure/postgres/src/repositories/OrganizationRepository.ts), [WorkspaceRepository.ts](../../packages/infrastructure/postgres/src/repositories/WorkspaceRepository.ts), [MembershipRepository.ts](../../packages/infrastructure/postgres/src/repositories/MembershipRepository.ts), [LicenseRepository.ts](../../packages/infrastructure/postgres/src/repositories/LicenseRepository.ts), [EntitlementRepository.ts](../../packages/infrastructure/postgres/src/repositories/EntitlementRepository.ts), [ConsumerRepository.ts](../../packages/infrastructure/postgres/src/repositories/ConsumerRepository.ts), [AuditRepository.ts](../../packages/infrastructure/postgres/src/repositories/AuditRepository.ts).
- **Migraciones revisadas:** `001`–`013` bajo `packages/infrastructure/postgres/migrations/`.
- En el estado de Git observado al comenzar la auditoría, los fuentes principales y los repositorios aparecían como no rastreados (`??`). No se modificaron.

## Recomendación

No iniciar Block 3.8 ni declarar `READY_FOR_E2E`. En una tarea posterior autorizada para cambios, primero se debe restaurar sintaxis válida del resolver y de IdentityRepository; después alinear sus dependencias y el mapeo con interfaces, tipos y columnas reales; definir cómo se proporcionan assignment y reglas explícitas al engine; e implementar/verificar la escritura de `audit_events`. Luego se deben ejecutar typecheck y pruebas contra PostgreSQL real.

## Clasificación final

**BLOCKED_BY_RUNTIME_CODE**

La única escritura realizada en esta auditoría es este reporte; no se modificaron fuentes, contratos ni migraciones.
