# Block 3.7.2 — Authorization Resolver Repair Audit

**Fecha:** 2026-11-04  
**Objetivo:** reparar daños sintácticos mínimos y decidir si el resolver permite iniciar Block 3.8.  
**Alcance:** `AuthorizationEngine`, `PostgresAuthorizationResolver`, repositorios PostgreSQL y contratos Core relacionados. No se modificaron contratos, motor, migraciones ni verticales.

## 1. Estado inicial

- `PostgresAuthorizationResolver.ts` tenía 21 bytes NUL, código fragmentado fuera de declaraciones válidas, interfaz de entrada duplicada, imports ausentes, y llamadas a métodos inexistentes. El parser TypeScript reportó 29 diagnósticos.
- `authorize()` terminaba en una denegación fija con `PostgresAuthorizationResolver not fully implemented yet`; no había una ruta funcional hacia la base de datos.
- El fragmento también construía evidencia incompatible con `AuthorizationEngine.authorizeCore()` y no registraba un evento de auditoría.
- `IdentityRepository.ts` tenía métodos fragmentados y código SQL huérfano después del cierre de clase; el parser reportó 97 diagnósticos.
- Los ocho repositorios de autorización y las migraciones 001–013 fueron comparados con las APIs, tipos y campos que el flujo necesita.

## 2. Matriz de contrato y estado actual

| Componente | Esperado | Actual inicial | Diferencia |
|---|---|---|---|
| Resolver: interfaz de entrada | Referencias de identity, organization, workspace, consumer y capability | Había una interfaz truncada más una segunda declaración con las cinco referencias | Archivo no parseable; la reparación conserva una única forma con esos cinco campos |
| Resolver: `authorize()` | Resolver datos PostgreSQL, producir evidencia Core y devolver una decisión basada en la política | Código no ejecutable; retorno final fijo `denied` | Sigue fail-closed y sin lógica de autorización; no se presenta como resuelto |
| `AuthorizationEngine.authorizeCore` | `CoreAuthorizationInput` completo → `Promise<AuthorizationEngineOutput>` | Requiere request, identity, organization, workspace, membresías de organización y workspace, license, entitlement y assignment | El fragmento no proporcionaba evidencia completa ni válida |
| `ExecutionRequest` | `request_id`, referencias, consumer, capability, `action`, `payload`, `timestamp` | El fragmento omitía varios campos y dejaba `request_id` y capability vacíos | No podría superar la validación inicial del engine |
| Resultado engine/resolver | Engine devuelve `policyId` y referencias de membresía; resolver declara `policy_id` | Convenciones distintas | Requiere mapeo explícito o decisión de contrato; no se cambió el tipo público |
| Identidad | Contrato `IdentityReference` requiere `identity_reference`, `status`, `provider_reference` | Migración 001 y repository exponen `id`, `user_id_core`, `status`, `legacy_ids`; no hay `provider_reference` en `identities` | Se necesita definir el mapeo de identidad; no se inventó equivalencia |
| Memberships | Engine necesita membership organization y workspace con scope, refs, roles, vigencia | Migración 006 permite ambas; repository ofrece búsquedas por identidad/organización y por identidad/workspace | El fragmento no consultaba ni mapeaba las dos memberships |
| Consumer y assignment | Engine exige consumer registrado y `ConsumerAssignment` activo | Migración 009/repository contienen consumer y capabilities; no hay tabla de asignaciones en 001–013 | No se puede verificar assignment desde el esquema actual |
| Política | Engine requiere una regla ALLOW/DENY explícita y matching por consumer, capability, action y roles | No hay tabla de reglas en 001–013 ni carga de reglas en el resolver | No existe fuente de política para certificar un ALLOW real |
| Auditoría | Insertar y leer `audit_events.event_type = authorization` | `AuditRepository.insert/query` existen; no se invocaban desde el resolver | No se emitía evento; `aggregate_id` exige UUID `identities.id`, distinto de la referencia pública |

### Matriz de repositorios

| Repositorio | Métodos reales relevantes | Método del fragmento anterior / diferencia |
|---|---|---|
| `IdentityRepository` | `findById`, `findByUserIdCore`, `findByProviderLink`, `findMappingBySource` | `findBy...` equivalentes, no los getters sugeridos por el fragmento. Estaba sintácticamente roto; se restauraron sus métodos existentes. |
| `OrganizationRepository` | `findByReference`, `findByOwner` | No implementa `getByReference`; se puede consultar por referencia. |
| `WorkspaceRepository` | `findByReference`, `findByOrganization` | No implementa `getByReference`; se puede consultar por referencia. |
| `MembershipRepository` | `findByIdentityAndOrganization`, `findByIdentityAndWorkspace` | No tiene un getter único; permite resolver por separado ambas memberships. |
| `LicenseRepository` | `findByOrganization`, `findByReference` | Existe equivalente de lectura por organización, llamado `findByOrganization`, no `getByOrganization`. |
| `EntitlementRepository` | `findByWorkspaceAndCapability`, `findByReference` | No implementa `getByWorkspaceLicenseCapability`; la búsqueda disponible no filtra por license. |
| `ConsumerRepository` | `findByConsumerId`, `findById` | No implementa `getByReference`; la columna y propiedad son `consumer_id`. |
| `AuditRepository` | `insert`, `query` | API suficiente para operaciones básicas, pero no había llamada desde el resolver. |

Los repositorios Organization, Workspace, Membership, License, Entitlement, Consumer y Audit pasaron el parser TypeScript durante la auditoría previa. Identity tenía 97 diagnósticos iniciales; tras restaurar las declaraciones, tiene cero.

## 3. Contratos y datos PostgreSQL revisados

Se leyeron los tipos `ExecutionRequest`, `IdentityReference`, `OrganizationReference`, `WorkspaceReference`, `Membership`, `LicenseReference`, `Entitlement`, `ConsumerAssignment`, `ExecutionDecision`, y las interfaces Identity/Organization/Workspace/Membership/License/Entitlement resolvers/providers, además de `ConsumerRegistry`.

| Migración | Tabla(s) / relaciones relevantes | Hallazgo de alineación |
|---|---|---|
| 001 | `identities`: UUID interno, `user_id_core`, status, JSONB legacy IDs | No contiene `provider_reference`; el audit event requiere su UUID interno. |
| 002 | `identity_providers` FK a `identities.user_id_core` | Proveedor externo ligado a identidad; no se usaba en el fragmento. |
| 003 | `identity_mappings` FK a `identities.user_id_core` | Mapeos de origen disponibles, no se usaban. |
| 004 | `organizations`; `owner_reference` escalar | No hay FK de owner a identidad. |
| 005 | `workspaces.organization_reference` FK a organizaciones | Relación workspace-organización disponible. |
| 006 | `memberships`; FK a identidad/organización/workspace, scope, roles y vigencia | Puede representar scopes requeridos; requiere dos consultas y mapeo tipado. |
| 007 | `licenses.organization_reference` FK, capacidades JSONB y vigencia | Puede resolver license y capabilities. |
| 008 | `entitlements` con FK de workspace/license, capability y vigencia | Relación disponible; repository no filtra por licencia en su método de lista. |
| 009 | `consumers.consumer_id`, status, capabilities JSONB | No tiene campo/tabla de assignment. |
| 010 | `grants`, consumer reference y decision | No contiene las reglas Core; su `policy_id` FK referencia `grants(id)`. |
| 011 | `audit_events`, `aggregate_id UUID` FK a `identities(id)`, event type y metadata | Puede guardar autorización, pero hay que emitirla y resolver UUID interno. |
| 012 | `system_context`, identidad UUID y refs de organización/workspace/license | No proporciona consumer assignment ni reglas Core. |
| 013 | `system_sessions`, identidad UUID y vigencias de sesión | No proporciona consumer assignment ni reglas Core. |

## 4. Cambios realizados

- [PostgresAuthorizationResolver.ts](../../packages/consumer-registry/src/authorization/PostgresAuthorizationResolver.ts): eliminados bytes NUL y fragmentos inválidos; restauradas las interfaces públicas únicas y una clase sintácticamente válida. `authorize()` conserva el retorno fail-closed preexistente. No se añadieron consultas ni se simuló autorización.
- [IdentityRepository.ts](../../packages/infrastructure/postgres/src/repositories/IdentityRepository.ts): reubicados dentro de la clase los métodos `findById` y `findByUserIdCore`, usando las consultas que ya estaban fragmentadas fuera de ella. No se cambió su comportamiento ni SQL.
- No se modificaron `AuthorizationEngine`, contratos, package manifests, repositorios adicionales, migraciones o seeds.

## 5. Validaciones ejecutadas

1. **Parser TypeScript de archivos modificados**, usando la instalación local de TypeScript:
   - Resolver: 0 diagnósticos; 0 bytes NUL.
   - IdentityRepository: 0 diagnósticos; 0 bytes NUL.
2. **Test de conexión requerido**, con el ejecutable local y credenciales del contenedor PostgreSQL `punto-cero-postgres`:
   - Comando: `packages/infrastructure/postgres/node_modules/.bin/vitest.cmd run packages/infrastructure/postgres/tests/connection.test.ts`
   - Resultado: 1 archivo aprobado; 5/5 tests aprobados; exit code 0.
3. **E2E authorization:** no ejecutado, conforme a la instrucción.
4. No se ejecutó typecheck/build del workspace ni se modificaron archivos de configuración de TypeScript.

## 6. Riesgos pendientes

- El resolver conserva intencionalmente la denegación fija; no puede producir un ALLOW.
- No hay integración ejecutable entre el resolver y los repositorios o `AuthorizationEngine.authorizeCore()`.
- La interfaz de salida usa `policy_id`, mientras el engine expone `policyId`.
- Aún deben resolverse, sin inventar equivalencias, los mapeos de identidad y fechas (`Date` del repository frente a fechas `string` de contratos).
- El esquema no provee consumer assignment ni reglas explícitas de autorización; no hay fuente configurada para ambas.
- No se persiste un audit event de autorización.
- Por lo anterior, una prueba E2E no podría certificar válidamente los flujos ALLOW, DENY por las razones esperadas y auditoría.

## 7. Clasificación final

**BLOCKED_BY_RUNTIME_CODE**

Los daños sintácticos locales están reparados y validados, pero `authorize()` sigue retornando una denegación fija; no existe flujo runtime de PostgreSQL, llamada efectiva a `authorizeCore()` ni escritura de auditoría. También queda pendiente alinear la evidencia que exige el engine con los datos/fuentes presentes en el esquema. No continuar a Block 3.8 hasta implementar y validar esos puntos sin cambiar contratos públicos ni arquitectura.
