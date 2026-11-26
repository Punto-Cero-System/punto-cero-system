# System vs. Legal — Matriz Oficial de Propiedad Arquitectónica

**Proyecto:** Punto Cero System  
**Repositorio System:** C:\Users\darwi\punto-cero-system  
**Repositorio Legal:** C:\Users\darwi\Documents\punto-cero-legal  
**Tipo:** auditoría y documentación, solo lectura.  
**Documentos base:** docs/governance/LEGAL-TO-SYSTEM-MIGRATION-RECONCILIATION.md, docs/governance/LEGAL-TO-SYSTEM-SECOND-VALIDATION.md

## 1. Propósito y alcance

Establecer la propiedad arquitectónica definitiva entre Punto Cero System (Core L1 universal) y Punto Cero Legal (L2 jurídico). El objetivo es que cualquier desarrollador pueda identificar, sin ambigüedad, qué debe desarrollarse en System, qué debe permanecer en Legal y cómo deben comunicarse ambos sin duplicar responsabilidades ni romper el producto jurídico.

Alcance: responsabilidades universales, componentes compartidos, duplicaciones, migraciones no operativas y límites de dominio jurídico. No incluye implementación.
## 2. Principios de propiedad arquitectónica

1. System es autoridad de identidad global, organizaciones universales, workspaces, membresías, licencias y autorización universal.
2. Legal conserva sus modelos y operaciones jurídicas (casos, expedientes, documentos, firmas, procesos, clientes, abogados, workflows).
3. Los permisos globales se evalúan en System; las reglas de acceso a expedientes y operaciones jurídicas permanecen en Legal.
4. Legal no debe crear una segunda identidad global ni un gateway universal independiente.
5. Legal debe consumir contratos y servicios de System mediante el Universal Consumer Adapter.
6. No eliminar ni reemplazar componentes históricos sin verificar dependencias y equivalencia funcional.
7. No trasladar datos clínicos, jurídicos o comerciales de dominio a System.
8. Un contrato, modelo o archivo no equivale a implementación productiva.

## 3. Matriz de responsabilidades System (SYSTEM_OWNED)

| Responsabilidad | Propietario | Rutas principales System | Estado actual | Evidencia | Acción recomendada |
|---|---|---|---|---|---|
| Identidad global | System | backend/models/identity.py, backend/models/user.py, packages/contracts/src/foundation/identity/* | Fundación parcial; migrado físicamente 12 archivos (transformado) | Commits 5f83b7b, a62c327; modelos pydantic/TS | Reconciliar modelo canónico; persistir vínculos con unicidad issuer+subject |
| Resolución y vinculación de identidad | System | backend/services/identity_resolution_service.py, identity_mapping_service.py, identity_core_service.py | In-memory; no wireado a rutas | Servicios Python; IdentityMappingService en memoria | Conectar a fuente canónica; mappings explícitos y auditables |
| Organizaciones universales | System | backend/models/registry.py (TenantRecord), packages/contracts/src/foundation/organization/*, packages/context-engine/src/governance/CoreProviders.ts | Fundación; providers in-memory | Registry migrado 6c4125a; interfaces TS | Persistir; provisioning y owner |
| Workspaces | System | backend/models/workspace_foundation.py, workspace_context.py, packages/contracts/src/foundation/workspace/* | Fundación; solo lectura/declarativo | Foundation 8.12/8.13; TS contracts | Persistir; estado y vertical |
| Membresías | System | backend/models/registry.py (MembershipRecord), packages/contracts/src/foundation/membership/* | Fundación; in-memory | Registry migrado; TS contracts | Persistir; administración de membresías |
| Roles y autorización global | System | packages/consumer-registry/src/authorization/AuthorizationEngine.ts, backend/models/authorization.py, authorization_core_service.py | Motor TS real fail-closed; no conectado a fuentes durables | AuthorizationEngine + tests; modelos migrados | Adoptar como autoridad única; conectar evidencia persistente |
| Capacidades | System | backend/models/capability_registry.py, packages/consumer-registry/src/models/ConsumerUniversal.ts | Catálogos/contratos declarativos | Migrado 214a3eb; TS consumer | Catálogo/versionado único y publicación gobernada |
| Contexto global y de sesión | System (Core L1) | backend/models/core_context.py, identity_context.py, global_entry_context.py, core_session_context.py, servicios builders/resolvers | Fundación; solo lectura | Migrados c2d436b, 8bf377a, 37a24a6 | Integrar con resolución y selección explícita de workspace |
| Consumer Registry | System | packages/consumer-registry/src/registry/index.ts | In-memory (Map) | DefaultConsumerRegistry | Persistir; lifecycle y certificación |
| Universal Consumer Adapter | System | packages/universal-adapter/src/transport/AdapterRuntimeMapper.ts | Mapper con defecto de identidad (consumerId) | Adapter tests | Corregir boundary: principal autenticado explícito |
| Licencias | System | packages/contracts/src/foundation/licensing/LicenseReference.ts, packages/system-commercial/src/governance/OrganizationLicenseProvider.ts | Configurado en memoria | TS contracts/providers | Ciclo de vida, vigencia, revocación, persistencia |
| Entitlements | System | packages/contracts/src/foundation/licensing/Entitlement.ts, EntitlementResolver | Configurado en memoria | TS contracts/providers | Conectar con autorización y límites |
| Eventos y auditoría global | System | backend/models/core_event.py, core_event_store.py (Legal) | Fundación; sin store durable en System | Migrado 1c76af0 | Store append-only transversal |
| Entrada universal | System / One (decisión pendiente) | backend/services/global_entry_resolver.py, backend/models/global_entry_context.py | Derivación, no selección | Migrados b172f8b, 37a24a6 | Decidir owner (Core API vs One); contrato estable |
| Persistencia universal | System (puerto) | packages/infrastructure/postgres/postgres-adapter.ts, postgres-repository-adapter.ts | Solo interfaces | Interfaces de repositorio | Implementar driver, schema, migraciones, transacciones |

## 4. Matriz de responsabilidades Legal (LEGAL_OWNED)

| Responsabilidad | Propietario | Rutas principales Legal | Estado actual | Acción recomendada |
|---|---|---|---|---|
| Casos / expedientes | Legal | backend/models/case.py, case_activity.py, enterprise_cases.py; backend/routes/cases.py, enterprise_case_routes.py | Dominio jurídico operativo | Conservar; consumir identidad/workspace System vía adapter |
| Firmas y operaciones jurídicas | Legal | backend/models/firm.py, firm_config.py; backend/routes/firms.py, firm_management.py, firm_config.py, firm_os.py | Dominio jurídico operativo | Conservar; no migrar a Core |
| Leads | Legal | backend/models/lead.py; backend/routes/leads.py, public_intake.py | Dominio comercial/jurídico | Conservar |
| Clientes jurídicos | Legal | backend/routes/clients.py, customer360.py | Dominio jurídico | Conservar |
| Documentos jurídicos | Legal | backend/routes/documents.py, enterprise_document_routes.py, enterprise_document_service.py | Dominio jurídico | Conservar |
| Procesos y actuaciones jurídicas | Legal | backend/routes/timeline.py, case_activity.py, enterprise_case_service.py | Dominio jurídico | Conservar |
| Abogados y profesionales jurídicos | Legal | backend/models/rbac.py, user.py (perfil jurídico), enterprise_user_service.py | Roles profesionales de firma | Conservar; System solo recibe referencias globales |
| Workflows jurídicos | Legal | backend/routes/darwin_workflows.py, legal_os*.py, enterprise_* | Dominio jurídico | Conservar |
| Reglas de negocio Legal | Legal | backend/services/legal_os_engines.py, legal_os_core.py, access_policy.py | Dominio jurídico | Conservar |
| Permisos sobre expedientes y operaciones jurídicas | Legal | backend/models/rbac.py, enterprise_permission_service.py, enterprise_rbac_routes.py | RBAC profesional de firma | Conservar; System gobierna solo membresía/roles globales |
| Legal OS | Legal | backend/legal_os*.py, routes/legal_os.py | Producto jurídico | Conservar |
| Frontend y UX Legal | Legal | frontend/* | Producto jurídico | Conservar |
| Integraciones propias del dominio jurídico | Legal | backend/services/crm_integration_service.py, communication_*, billing_service.py, etc. | Dominio jurídico/comercial | Conservar; no trasladar datos de dominio |
| Facturación de honorarios/servicios jurídicos | Legal | backend/models/billing.py, invoice.py, subscription.py; routes/billing.py, invoices.py, payment.py, subscriptions.py | Semántica distinta a licencia de acceso | Conservar; separar de entitlements System |
| Identidad local/perfil jurídico | Legal | backend/models/user.py, user_identity.py, system_identity.py, entity_identity.py | Perfil y trazabilidad jurídica | Conservar referencias; consumir identidad global System |
| Workspace de práctica jurídica | Legal | backend/models/workspace_access.py, workspace_context.py (Legal) | Acceso a expedientes | Conservar; mapear a workspace universal System |
| Auditoría de dominio jurídico | Legal | backend/models/enterprise_audit.py, enterprise_audit_service.py, routes/audit.py | Auditoría de negocio jurídico | Conservar; System audita solo operaciones universales |

## 5. Matriz de servicios System consumidos por Legal (SYSTEM_CONSUMED_BY_LEGAL)

| Servicio System | Legal lo consume mediante | Estado | Riesgo si no se consume |
|---|---|---|---|
| Identidad global | Universal Consumer Adapter | No operativo (contratos only) | Legal mantiene identidad local duplicada |
| Resolución de identidad | Adapter / contratos | In-memory | Mappings inconsistentes |
| Organizaciones universales | Adapter | In-memory | Organizaciones paralelas |
| Workspaces universales | Adapter | In-memory | Workspaces duplicados |
| Membresías | Adapter | In-memory | Membresías inconsistentes |
| Autorización global | Adapter + ExecutionRequest | Motor TS no conectado | Doble autoridad |
| Capacidades | Adapter | Declarativo | Capabilities sin gobernanza |
| Licencias/entitlements | Adapter | In-memory | Acceso no gobernado |
| Eventos/auditoría global | Adapter/contratos | Sin store durable | Auditoría fragmentada |
| Entrada universal | Adapter | Derivación | Destino inconsistente |

## 6. Inventario de archivos duplicados (DUPLICATED_REQUIRES_RECONCILIATION)

| Archivo Legal | Archivo System | Mismo nombre | SHA distinto | Clasificación | Acción |
|---|---|---|---|---|---|
| backend/models/identity.py | backend/models/identity.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Reconciliar modelo canónico |
| backend/models/user.py | backend/models/user.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Separar perfil jurídico de identidad global |
| backend/models/authorization.py | backend/models/authorization.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Autoridad única en System |
| backend/models/capability_registry.py | backend/models/capability_registry.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Catálogo único |
| backend/models/core_event.py | backend/models/core_event.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Eventos transversales vs dominio |
| backend/models/registry.py | backend/models/registry.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Registry único |
| backend/models/core_context.py | backend/models/core_context.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Core L1 canónico |
| backend/models/identity_context.py | backend/models/identity_context.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Core L1 canónico |
| backend/models/global_entry_context.py | backend/models/global_entry_context.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Core L1 canónico |
| backend/models/core_session_context.py | backend/models/core_session_context.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Core L1 canónico |
| backend/models/workspace_context.py | backend/models/workspace_context.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Separar universal vs práctica |
| backend/models/workspace_foundation.py | backend/models/workspace_foundation.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Separar universal vs práctica |
| backend/services/identity_resolution_service.py | backend/services/identity_resolution_service.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Fuente canónica System |
| backend/services/identity_mapping_service.py | backend/services/identity_mapping_service.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Persistir mappings en System |
| backend/services/global_entry_resolver.py | backend/services/global_entry_resolver.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Unificar derivación |
| backend/services/core_session_context_builder.py | backend/services/core_session_context_builder.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Unificar builder |
| backend/services/identity_core_service.py | backend/services/identity_core_service.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Unificar servicio estructural |
| backend/services/workspace_resolver.py | backend/services/workspace_resolver.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Separar universal vs práctica |
| backend/services/authorization_core_service.py | backend/services/authorization_core_service.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Autoridad única System |
| backend/services/core_context_consumer.py | backend/services/core_context_consumer.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Unificar consumidor |
| backend/services/vertical_context_binder.py | backend/services/vertical_context_binder.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Separar universal vs vertical |
| backend/services/identity_bridge_service.py | backend/services/identity_bridge_service.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Unificar bridge |
| backend/models/authorization_foundation.py | backend/models/authorization_foundation.py | Sí | Sí | DUPLICATED_REQUIRES_RECONCILIATION | Autoridad única System |

## 7. Dependencias de Legal sobre componentes universales (SYSTEM_CONSUMED_BY_LEGAL)

Legal depende funcionalmente de los siguientes componentes universales, hoy duplicados o parciales:

- Identidad global y mappings legacy: Legal mantiene login/JWT y perfiles; System debe ser autoridad canónica.
- Organización/tenant y workspace: Legal tiene workspace_access y enterprise_tenant; System debe ser fuente universal.
- Membresías y roles globales: Legal tiene RBAC profesional; System gobierna membresía global.
- Contexto global/entrada: Legal tiene core_context y global_entry_resolver; System (Core L1) debe ser autoridad.
- Capacidades: Legal tiene capability_registry; System debe gobernar catálogo/versionado.
- Consumer registry/adapters: Legal tiene snapshots/adapters; System debe ser registry.
- Licencias/entitlements: Legal tiene billing/suscripciones; System gobierna acceso a producto.
- Eventos/auditoría: Legal tiene core_event y enterprise_audit; System audita operaciones universales.

## 8. Componentes migrados que todavía no son operativos (MIGRATED_BUT_NOT_OPERATIONAL)

- 12 archivos Python migrados por commits dedicados (identity, user, authorization, capability_registry, core_event, registry, identity_core_service, core_session_context_builder, global_entry_resolver, core_context, identity_context, global_entry_context).
- Contratos TS de identidad/organización/workspace/membresía/licencia/entitlement/consumer/execution.
- AuthorizationEngine TS (con tests, pero sin fuentes durables).
- Providers configurables en memoria (CoreProviders, OrganizationLicenseProvider, DefaultConsumerRegistry).
- Universal Adapter (con defecto de identidad).
- Interfaces PostgreSQL (sin implementación).

Ninguno está operativo end-to-end ni persistente.

## 9. Componentes que no deben migrarse (LEGAL_OWNED / no migrar)

- Casos, expedientes, actividades, timelines.
- Firmas, configuración de firma, operaciones jurídicas.
- Leads, clientes, customer360.
- Documentos jurídicos.
- Procesos y actuaciones jurídicas.
- Abogados/profesionales y RBAC de firma.
- Workflows jurídicos y Legal OS.
- Frontend y UX Legal.
- Facturación de honorarios, pagos, suscripciones de servicios jurídicos.
- Integraciones de dominio jurídico (CRM, comunicaciones, billing).
- Permisos sobre expedientes y operaciones jurídicas.
- Auditoría de negocio jurídico.
- Datos históricos de Legal.

## 10. Riesgos de separación

1. Doble autoridad de identidad si Legal mantiene su propio login sin consumir System.
2. Doble autoridad de autorización si RBAC profesional se mezcla con roles globales.
3. Duplicación de workspace/organización si Legal no mapea a los universales.
4. Pérdida de trazabilidad si los mappings legacy no se persisten.
5. Confusión entre licencia de acceso (System) y facturación de servicios (Legal).
6. Integración rota si el adapter sigue usando consumerId como identidad.
7. Regresión del producto jurídico si se eliminan componentes Legal sin verificar dependencias.
8. Worktree no reproducible (archivos sin rastrear) que dificulta auditoría y CI.

## 11. Orden recomendado para resolver duplicaciones

1. Acordar autoridad y baseline reproducible (System vs Core).
2. Reconciliar contratos/modelos duplicados y definir contrato canónico por responsabilidad.
3. Corregir adapter para identidad autenticada explícita.
4. Conectar identidad System a proveedor de autenticación y mappings legacy auditables.
5. Implementar persistencia durable y migraciones.
6. Provisioning de organization/workspace/membresías.
7. Unificar consumer registry y assignment con capabilities/policies persistentes.
8. Conectar AuthorizationEngine a fuentes persistentes y policy authority única.
9. Definir límites comerciales billing vs license/entitlement.
10. Revisar profiles/RBAC/audit/core-event archivo por archivo.
11. Integrar adapters de consumidores y ejecutar suites en CI.
12. No modificar Legal hasta comprobar integración canónica.

## 12. Arquitectura objetivo

- **System (Core L1):** identidad global, resolución/mappings, organizaciones, workspaces, membresías, autorización global, capabilities, contexto, consumer registry, adapter, licencias, entitlements, eventos/auditoría transversales, persistencia universal, entrada universal.
- **Legal (L2):** casos, expedientes, documentos, procesos, clientes, abogados, workflows, reglas de negocio jurídicas, permisos sobre expedientes, Legal OS, frontend, facturación de honorarios, auditoría de dominio.
- **Comunicación:** contratos neutrales + Universal Consumer Adapter, con ExecutionRequest que lleva identidad autenticada explícita, organization, workspace, capability, action y evidencia.
- **Persistencia:** System posee stores universales; Legal posee stores de dominio jurídico. No se comparten datos de dominio.

## 13. Conclusión y decisiones pendientes de aprobación

### Decisiones pendientes

1. Confirmar que System es la única autoridad universal frente a `punto-cero-system-core`.
2. Decidir owner de entrada universal: Core API vs One.
3. Definir política de migración de mappings legacy (issuer/subject) y unicidad.
4. Definir límites entre billing Legal y license/entitlement System.
5. Aprobar reconciliación archivo por archivo de profiles, RBAC, audit y core-event.
6. Aprobar plan de persistencia y migraciones antes de usar datos reales.

### Conclusión

System debe poseer las responsabilidades universales (identidad, organización, workspace, membresía, autorización, capabilities, consumer registry, adapter, licencias, entitlements, eventos/auditoría, contexto, entrada). Legal debe conservar exclusivamente su dominio jurídico y consumir los servicios universales de System mediante contratos y el Universal Consumer Adapter. Las duplicaciones identificadas requieren reconciliación, no eliminación prematura. No se considera migrado ningún componente hasta que tenga autoridad única, integración operativa, persistencia productiva y pruebas reproducibles. Legal permanece intacto y dueño de expedientes, casos, firmas, clientes, procesos, documentos, workflows y facturación jurídica.

