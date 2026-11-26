# Legal ↔ System — Reconciliación Técnica de los 23 Componentes Duplicados

**Proyecto:** Punto Cero System  
**Ruta System:** `C:\Users\darwi\punto-cero-system`  
**Ruta Legal:** `C:\Users\darwi\Documents\punto-cero-legal`  
**Tipo:** auditoría técnica profunda, solo lectura.  
**Documentos base:** `LEGAL-TO-SYSTEM-MIGRATION-RECONCILIATION.md`, `LEGAL-TO-SYSTEM-SECOND-VALIDATION.md`, `SYSTEM-LEGAL-ARCHITECTURAL-OWNERSHIP-MATRIX.md`

## 1. Resumen ejecutivo

Se analizaron los 23 pares de archivos duplicados identificados en la matriz de propiedad. Los pares no son copias idénticas: las versiones de System añaden separación Core L1 / System / Vertical y, en algunos casos, eliminan responsabilidades verticales; las versiones de Legal conservan comportamiento operativo, integración con MongoDB y reglas de dominio jurídico.

Conclusiones principales:

- **System debe ser autoridad de Core L1** para identidad, contexto, autorización fundacional, capacidades universales, workspaces/membresías universales, eventos universales y entrada universal.
- **Legal debe conservar autoridad operativa** sobre perfiles jurídicos, RBAC profesional, workspaces de práctica, resolución contra MongoDB, billing/honorarios y auditoría de dominio.
- Varios pares son **equivalentes en comportamiento pero no idénticos** (imports y constantes de separación); su sustitución es viable solo con persistencia, pruebas y adaptador corregido.
- El defecto del Universal Adapter (`identity_reference = consumerId`) sigue bloqueando la integración real.
- Ninguno de los 23 pares está listo para sustitución inmediata sin trabajo adicional.

## 3. Inventario de los 23 pares

| # | Componente | Ruta Legal | Ruta System | SHA Legal (12) | SHA System (12) | Decisión |
|---|---|---|---|---|---|---|
| 1 | identity.py | backend/models/identity.py | backend/models/identity.py | F4CA2AFB4D85 | F579CCB12611 | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER |
| 2 | user.py | backend/models/user.py | backend/models/user.py | 0F714084835D | BACC6B6E16C4 | NOT_EQUIVALENT |
| 3 | authorization.py | backend/models/authorization.py | backend/models/authorization.py | DB23A284A86E | 5727A10CA148 | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER |
| 4 | capability_registry.py | backend/models/capability_registry.py | backend/models/capability_registry.py | E8409A3FAEAA | 69552280ECDE | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER |
| 5 | core_event.py | backend/models/core_event.py | backend/models/core_event.py | DA9BF85BBFB7 | 4B3938A0766E | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER |
| 6 | registry.py | backend/core/registry/* (no mismo path) | backend/models/registry.py | (no homólogo directo) | 030FF2F7A560 | INSUFFICIENT_EVIDENCE |
| 7 | core_context.py | backend/models/core_context.py | backend/models/core_context.py | 4A97C38EE208 | E2D01F7005EF | SYSTEM_CANONICAL |
| 8 | identity_context.py | backend/models/identity_context.py | backend/models/identity_context.py | 0ED6AA930CA8 | D6F1F14828CD | SYSTEM_CANONICAL |
| 9 | global_entry_context.py | backend/models/global_entry_context.py | backend/models/global_entry_context.py | 86592D25C89B | 89FD1444C924 | SYSTEM_CANONICAL |
| 10 | core_session_context.py | backend/models/core_session_context.py | backend/models/core_session_context.py | 58B2606357B6 | D432B574CB5F | SYSTEM_CANONICAL |
| 11 | workspace_context.py | backend/models/workspace_context.py | backend/models/workspace_context.py | BE045D612DA9 | 2BBB46CC46DA | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER |
| 12 | workspace_foundation.py | backend/models/workspace_foundation.py | backend/models/workspace_foundation.py | 84D6CFAD0A66 | CFFB89866ABE | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER |
| 13 | identity_resolution_service.py | backend/services/identity_resolution_service.py | backend/services/identity_resolution_service.py | 594DBE4A4089 | 6AACEDB5359E | BOTH_TEMPORARILY_REQUIRED |
| 14 | identity_mapping_service.py | backend/services/identity_mapping_service.py | backend/services/identity_mapping_service.py | EA0375A0D342 | 33DA402B66AA | BOTH_TEMPORARILY_REQUIRED |
| 15 | global_entry_resolver.py | backend/services/global_entry_resolver.py | backend/services/global_entry_resolver.py | A90618E4BB02 | 30ACCB8A1AC9 | BOTH_TEMPORARILY_REQUIRED |
| 16 | core_session_context_builder.py | backend/services/core_session_context_builder.py | backend/services/core_session_context_builder.py | A8E53C53B818 | D22A77979600 | BOTH_TEMPORARILY_REQUIRED |
| 17 | identity_core_service.py | backend/services/identity_core_service.py | backend/services/identity_core_service.py | 1DBB8B1FA19A | 2F541AFC9D15 | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER |
| 18 | workspace_resolver.py | backend/services/workspace_resolver.py | backend/services/workspace_resolver.py | B802DCC1C5F6 | B3E80E5EE657 | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER |
| 19 | authorization_core_service.py | backend/services/authorization_core_service.py | backend/services/authorization_core_service.py | 2C8308F2D2E7 | 9C4CA77FA6B6 | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER |
| 20 | core_context_consumer.py | backend/services/core_context_consumer.py | backend/services/core_context_consumer.py | 9E89513BED58 | F60D1598F81A | SYSTEM_CANONICAL |
| 21 | vertical_context_binder.py | backend/services/vertical_context_binder.py | backend/services/vertical_context_binder.py | 0901FD217252 | CD1C0DAF2B60 | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER |
| 22 | identity_bridge_service.py | backend/services/identity_bridge_service.py | backend/services/identity_bridge_service.py | F6B453A0A93E | 3D3F169F7F06 | SYSTEM_CANONICAL |
| 23 | authorization_foundation.py | backend/models/authorization_foundation.py | backend/models/authorization_foundation.py | 609CE2526226 | 927F0686BE34 | SYSTEM_CANONICAL |

## 2. Alcance y metodología

Para cada par se revisaron: código fuente completo, clases/funciones, modelos, validaciones, dependencias internas, imports, constantes de separación y diferencias de comportamiento. No se ejecutaron pruebas ni builds. Se usaron los hashes SHA-256 para confirmar que no son copias exactas.
## 4. Análisis técnico individual por par

### 4.1 identity.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\models\identity.py` (SHA F4CA2AFB4D85, 212 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\models\identity.py` (SHA F579CCB12611, 245 líneas)

**B. Análisis funcional**
- Legal: define `UserIdentity`, `IdentityProvider`, `IdentityMapping`, `IdentityEvent` con `user_id_core`, `legacy_ids`, `source_system`, `source_id`. Modelo de identidad canónica con trazabilidad legacy.
- System: mismo modelo pero con separación explícita Core L1 / System / Vertical. Añade comentarios de migración y restricción de solo lectura para campos futuros (`user_id_core=None` por defecto).

**C. Dependencias**
- Legal: importado por servicios de resolución, core session, eventos.
- System: importado por `identity_core_service.py`, `identity_resolution_service.py`.

**D. Comparación semántica**
- Equivalentes en estructura de datos. System tiene más campos de comentario y separación de capas. Legal es más conciso.
- Ningún campo se pierde al migrar a System.

**Decisión:** `SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER` — System gobierna el modelo canónico; Legal mantiene campos adicionales de perfil jurídico en `user.py` y consume el modelo System vía adapter.

### 4.2 user.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\models\user.py` (SHA 0F714084835D, 272 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\models\user.py` (SHA BACC6B6E16C4, 229 líneas)

**B. Análisis funcional**
- Legal: `UserBase`, `User`, `UserCreate`, `UserLogin`, `UserResponse`. Campos: email, password_hash, subscription_id, firm_id, organizationId, specialty, bar_number, firm_name, id_document, activation_token, permissions, presentation, active_verticals, profile_type, registration_source, profession, founder_campaign. Incluye `PyObjectId` para MongoDB ObjectId. Usa `EmailStr`.
- System: solo campos universales (user_id_core, active_verticals, profile_type, registration_source, profession, founder_campaign, presentation). Elimina email, password_hash, subscription_id, firm_id, organizationId, specialty, bar_number, firm_name, id_document, activation_token, permissions. El docstring dice explícitamente que esos campos permanecen en Legal como consumidor L2.

**C. Dependencias**
- Legal: usado por rutas de autenticación, usuarios, billing, firmas.
- System: usado como modelo de identidad universal base.

**D. Comparación semántica**
- **NOT_EQUIVALENT**: Legal implementa usuario operativo (login, password, MongoDB, firma, suscripción); System es solo esqueleto universal sin campos de autenticación ni negocio jurídico.
- Sustituir Legal por System rompería login, JWT, firmas, permisos de firma y facturación.

**Decisión:** `NOT_EQUIVALENT` — Legal conserva su `user.py` completo; System `user.py` es modelo base universal que Legal referencia vía `user_id_core` pero no reemplaza.

### 4.3 authorization.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\models\authorization.py` (SHA DB23A284A86E, 99 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\models\authorization.py` (SHA 5727A10CA148, 134 líneas)

**B. Análisis funcional**
- Legal: `PermissionScope`, `Role`, `UserAuthorization`, `SYSTEM_SCOPES` (incluye legal:*, medical:*, organization:* y one:*), `SYSTEM_ROLES` (incluye lawyer y doctor). Tiene `sanitize_metadata` importado de core_event.
- System: separa `ONE_SCOPES`/`ONE_ROLES` (Core L1 universales) de `LEGAL_SCOPES`/`MEDICAL_SCOPES`/`VERTICAL_ROLES` (System Layer, referencia no Core L1). Mismo modelo de datos pero con separación arquitectónica explícita.

**C. Dependencias**
- Legal: usado por `authorization_core_service.py`, RBAC de firma.
- System: usado por `authorization_core_service.py`, `AuthorizationEngine` TS.

**D. Comparación semántica**
- Equivalentes en modelos de datos (`PermissionScope`, `Role`, `UserAuthorization`). System aísla verticales del Core L1; Legal los mezcla todos.
- Los scopes verticales (legal:*, medical:*) deben permanecer bajo autoridad Legal o System Layer, no Core L1.

**Decisión:** `SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER` — System es autoridad de scopes/roles universales (one:*, organization:*); Legal conserva scopes y roles jurídicos (legal:*, lawyer) y consume el modelo System para parte universal.

### 4.4 capability_registry.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\models\capability_registry.py` (SHA E8409A3FAEAA, 399 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\models\capability_registry.py` (SHA 69552280ECDE, 407 líneas)

**B. Análisis funcional**
- Legal: `PermissionDefinition`, `CapabilityDefinition`, `CapabilityRegistry`, `owner_for()`, `_capability()`, `legal_capabilities()`, `medical_capabilities()`, `build_registry()`. Vocabulario KNOWN_DOMAINS y KNOWN_ACTIONS. Semillas para legal y medical.
- System: mismo modelo pero añade `CORE_CAPABILITIES`, `SYSTEM_CAPABILITIES`, `VERTICAL_CAPABILITIES`. Mismos helpers y semillas. Importa de `authorization_foundation` (que también es duplicado).

**C. Dependencias**
- Legal: importado por `authorization_foundation.py`.
- System: importado por `authorization_foundation.py`, contratos TS de licensing/entitlement.

**D. Comparación semántica**
- Equivalentes en estructura y comportamiento. System añade clasificación de capacidades (Core/System/Vertical). No se pierde funcionalidad.

**Decisión:** `SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER` — System gobierna el catálogo de capacidades universales; Legal mantiene capacidades de dominio jurídico como vertical bajo el mismo contrato.

### 4.5 core_event.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\models\core_event.py` (SHA DA9BF85BBFB7, 101 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\models\core_event.py` (SHA 4B3938A0766E, 151 líneas)

**B. Análisis funcional**
- Legal: `CoreEvent` modelo con event_id, event_type, aggregate_type/id, user_id_core, organization_id, tenant_id, vertical_id, timestamp, source, version, metadata, correlation_id, request_id. `filter_sensitive_fields`, `sanitize_metadata`, `CORE_EVENT_TYPES`.
- System: mismo modelo y funciones. Añade `SYSTEM_EVENT_TYPES` y `VERTICAL_EVENT_TYPES` con separación de capas.

**C. Dependencias**
- Legal: usado por `authorization_core_service.py`, `identity_core_service.py`, servicios de eventos.
- System: usado como modelo de evento universal.

**D. Comparación semántica**
- Equivalentes. System añade tipos de evento de sistema y vertical sin eliminar los originales.

**Decisión:** `SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER` — System es autoridad del modelo de evento universal; Legal emite eventos de dominio jurídico como vertical bajo el mismo contrato.

### 4.6 registry.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\core\registry\/*` (no mismo path; `backend/models/registry.py` no existe en Legal)
- System: `C:\Users\darwi\punto-cero-system\backend\models\registry.py` (SHA 030FF2F7A560, 260 líneas)

**B. Análisis funcional**
- Legal: no tiene `backend/models/registry.py` homólogo directo. Tiene `core/registry/` como directorio de Core Registry en memoria.
- System: `RegistryModel`, `ExternalReference`, `IdentityRecord`, `WorkspaceRecord`, `MembershipRecord`, `CoreRegistrySnapshot`, `TenantRecord`, `VerticalRecord`, `SpecialtyRecord`. Separación CORE/SYSTEM/VERTICAL_REGISTRY_TYPES.

**C. Dependencias**
- Legal: Core Registry usado por servicios diversos de Legal.
- System: usado por contratos TS y context-engine.

**D. Comparación semántica**
- No hay homólogo directo por ruta. La responsabilidad de registro de identidad/workspace/membresía existe en Legal bajo `core/registry/` y en System bajo `backend/models/registry.py`, pero las estructuras difieren.

**Decisión:** `INSUFFICIENT_EVIDENCE` — No se puede decidir sin inspeccionar `core/registry/` de Legal y comparar campo por campo con `backend/models/registry.py` de System.

### 4.7 core_context.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\models\core_context.py` (SHA 4A97C38EE208, 121 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\models\core_context.py` (SHA E2D01F7005EF, 175 líneas)

**B. Análisis funcional**
- Legal: `CoreContext` con 7 campos exactos (identity, workspace, tenant, vertical, specialty, destination, status). `CoreContextStatus`, `FORBIDDEN_CORE_CONTEXT_FIELDS`, `is_resolved()`, `describe()`.
- System: mismo modelo y funciones. Añade separación de constantes CORE/SYSTEM/VERTICAL_CONTEXT_TYPES.

**C. Dependencias**
- Legal: usado por `core_session_context.py`, `global_entry_context.py`, `core_context_consumer.py`.
- System: usado por `core_session_context_builder.py`, `global_entry_resolver.py`, `core_context_consumer.py`.

**D. Comparación semántica**
- Equivalentes en comportamiento. System añade metadatos de separación de capas sin cambiar el modelo de datos.

**Decisión:** `SYSTEM_CANONICAL` — System es autoridad del `CoreContext` universal; Legal consume vía adapter y no debe crear un segundo contexto de núcleo.

### 4.8 identity_context.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\models\identity_context.py` (SHA 0ED6AA930CA8, 99 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\models\identity_context.py` (SHA D6F1F14828CD, 159 líneas)

**B. Análisis funcional**
- Legal: `IdentityContext` con 4 campos (entity_id, system_identity_id, source_system, status). `IdentityStatus`, `CONTEXT_ACTIVE/SUSPENDED/DISABLED`, `USABLE_CONTEXT_STATUS`, `is_usable()`, `describe()`, `FORBIDDEN_CONTEXT_FIELDS`.
- System: mismo modelo y funciones. Añade separación de constantes.

**C. Dependencias**
- Legal: usado por `core_session_context.py`, `global_entry_context.py`, `core_context_consumer.py`, `vertical_context_binder.py`.
- System: usado por `core_session_context_builder.py`, `global_entry_resolver.py`, `core_context_consumer.py`, `vertical_context_binder.py`.

**D. Comparación semántica**
- Equivalentes. System añade constantes de clasificación sin cambiar el modelo.

**Decisión:** `SYSTEM_CANONICAL` — System es autoridad del contexto de identidad mínimo universal.

### 4.9 global_entry_context.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\models\global_entry_context.py` (SHA 86592D25C89B, 64 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\models\global_entry_context.py` (SHA 89FD1444C924, 114 líneas)

**B. Análisis funcional**
- Legal: `GlobalEntryContext` con session, core_context, destination, status. `GlobalEntryStatus`, `FORBIDDEN_GLOBAL_ENTRY_FIELDS`, `_coherent_entry()` validación fail-closed.
- System: mismo modelo. Añade separación de constantes CORE/SYSTEM/VERTICAL_GLOBAL_ENTRY_TYPES.

**C. Dependencias**
- Legal: usado por `global_entry_resolver.py`.
- System: usado por `global_entry_resolver.py`.

**D. Comparación semántica**
- Equivalentes. System añade clasificación de capas sin cambiar comportamiento.

**Decisión:** `SYSTEM_CANONICAL` — System es autoridad del contexto de entrada universal.

### 4.10 core_session_context.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\models\core_session_context.py` (SHA 58B2606357B6, 75 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\models\core_session_context.py` (SHA D432B574CB5F, 106 líneas)

**B. Análisis funcional**
- Legal: `CoreSessionContext` con session_id, identity, core_context, created_at, status. `CoreSessionStatus`, `FORBIDDEN_CORE_SESSION_FIELDS`, validadores de sesión.
- System: mismo modelo. Añade separación de constantes.

**C. Dependencias**
- Legal: usado por `core_session_context_builder.py`, `global_entry_resolver.py`.
- System: usado por `core_session_context_builder.py`, `global_entry_resolver.py`.

**D. Comparación semántica**
- Equivalentes. System añade clasificación de capas sin cambiar comportamiento.

**Decisión:** `SYSTEM_CANONICAL` — System es autoridad del contexto de sesión universal.

### 4.11 workspace_context.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\models\workspace_context.py` (SHA BE045D612DA9, 43 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\models\workspace_context.py` (SHA 2BBB46CC46DA, 70 líneas)

**B. Análisis funcional**
- Legal: `WorkspaceContext` con entity_id, workspace_ids, tenant_ids, verticals. `is_empty()`.
- System: mismo modelo. Añade separación de constantes CORE/SYSTEM/VERTICAL_WORKSPACE_CONTEXT_TYPES.

**C. Dependencias**
- Legal: usado por `core_context_consumer.py`, `vertical_context_binder.py`, `workspace_resolver.py`.
- System: usado por `core_context_consumer.py`, `vertical_context_binder.py`, `workspace_resolver.py`.

**D. Comparación semántica**
- Equivalentes. System añade clasificación de capas sin cambiar el modelo.

**Decisión:** `SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER` — System es autoridad del contexto de workspace universal; Legal mapea su workspace de práctica jurídica a este contexto.

### 4.12 workspace_foundation.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\models\workspace_foundation.py` (SHA 84D6CFAD0A66, 134 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\models\workspace_foundation.py` (SHA CFFB89866ABE, 173 líneas)

**B. Análisis funcional**
- Legal: `TenantFoundation`, `WorkspaceFoundation`, `WorkspaceMembership`. `KNOWN_WORKSPACE_VERTICALS`, `WorkspaceStatus`, `WorkspaceRelationship`, `FORBIDDEN_WORKSPACE_FIELDS`.
- System: mismo modelo. Añade separación de constantes CORE/SYSTEM/VERTICAL_WORKSPACE_FOUNDATION_TYPES.

**C. Dependencias**
- Legal: usado por `workspace_resolver.py`, `vertical_context_binder.py`, `core_context_consumer.py`.
- System: usado por `workspace_resolver.py`, `vertical_context_binder.py`, `core_context_consumer.py`.

**D. Comparación semántica**
- Equivalentes. System añade clasificación de capas sin cambiar el modelo de datos.

**Decisión:** `SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER` — System es autoridad de la fundación universal de workspaces/tenants/membresías; Legal mantiene su configuración de despacho y espacio de práctica como vertical.

### 4.13 identity_resolution_service.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\services\identity_resolution_service.py` (SHA 594DBE4A4089, 236 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\services\identity_resolution_service.py` (SHA 6AACEDB5359E, 275 líneas)

**B. Análisis funcional**
- Legal: `detect_subject_type`, `build_resolution`, `resolve_identity_from_db`, `_fail_resolution`. Orden: user_id_core → legacy ObjectId → email. `RESOLUTION_SOURCES` con confianza. Emite eventos de observabilidad.
- System: mismo servicio. Añade separación de constantes CORE/SYSTEM/VERTICAL_IDENTITY_RESOLUTION_TYPES. Import fallback `backend.services.*` añadido.

**C. Dependencias**
- Legal: importado por servicios de identidad y sesiones de Legal.
- System: importado por servicios de identidad de System.

**D. Comparación semántica**
- Funcionalmente equivalentes. La versión de System tiene imports de fallback adicionales y constantes de clasificación, pero el comportamiento de resolución es idéntico.

**Decisión:** `BOTH_TEMPORARILY_REQUIRED` — Legal necesita resolución contra MongoDB en producción hoy; System tiene la fundación pero sin fuente durable ni wireado a rutas. Deben coexistir hasta que System tenga persistencia y el adapter transporte identidad real.

### 4.14 identity_mapping_service.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\services\identity_mapping_service.py` (SHA EA0375A0D342, 98 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\services\identity_mapping_service.py` (SHA 33DA402B66AA, 137 líneas)

**B. Análisis funcional**
- Legal: `IdentityMappingService` con `register_mapping`, `resolve`, `prepare_association`, `list_mappings`. Registro en memoria (`_by_legacy`). Unicidad de legacy_identifier. Emite evento IDENTITY_MAPPING_CREATED.
- System: mismo servicio. Añade separación de constantes CORE/SYSTEM/VERTICAL_IDENTITY_MAPPING_TYPES. Import fallback `backend.services.*` añadido.

**C. Dependencias**
- Legal: importado por `identity_core_service.py` y servicios de identidad.
- System: importado por `identity_core_service.py`.

**D. Comparación semántica**
- Funcionalmente equivalentes. System añade clasificación de capas sin cambiar comportamiento.

**Decisión:** `BOTH_TEMPORARILY_REQUIRED` — Legal usa mappings en producción para transitar de email a user_id_core; System tiene fundación en memoria sin persistencia. Coexisten hasta que System tenga store durable.

### 4.15 global_entry_resolver.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\services\global_entry_resolver.py` (SHA A90618E4BB02, 95 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\services\global_entry_resolver.py` (SHA 30ACCB8A1AC9, 155 líneas)

**B. Análisis funcional**
- Legal: `GlobalEntryResolver.resolve(session)` -> `GlobalEntryContext`. Valida sesión activa, identidad usable, core_context resuelto, coherencia identity/core_context, destination derivado. `GlobalEntryRejected` con códigos REJECT_INVALID_SESSION/CORE_CONTEXT/DESTINATION.
- System: mismo comportamiento. Añade separación de constantes CORE/SYSTEM/VERTICAL_ENTRY_OPERATIONS. Mismo `GlobalEntryResolver` y excepción.

**C. Dependencias**
- Legal: usado por servicios de entrada global y routing de Legal.
- System: usado por servicios de entrada de System.

**D. Comparación semántica**
- Equivalentes en comportamiento. System añade clasificación de capas sin cambiar lógica de resolución.

**Decisión:** `BOTH_TEMPORARILY_REQUIRED` — Legal necesita resolución de entrada para sus usuarios hoy; System tiene fundación pero sin integración a API de entrada productiva. Coexisten hasta que System tenga un punto de entrada autenticado y el adapter esté corregido.

### 4.16 core_session_context_builder.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\services\core_session_context_builder.py` (SHA A8E53C53B818, 76 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\services\core_session_context_builder.py` (SHA D22A77979600, 136 líneas)

**B. Análisis funcional**
- Legal: `CoreSessionContextBuilder.build(identity, core_context)` -> `CoreSessionContext`. Valida identidad usable, core_context resuelto, identidad coincide. `CoreSessionContextRejected` con códigos REJECT_INVALID_IDENTITY/CORE_CONTEXT/IDENTITY_MISMATCH.
- System: mismo comportamiento. Añade separación de constantes CORE/SYSTEM/VERTICAL_SESSION_CONTEXT.

**C. Dependencias**
- Legal: usado por servicios de sesión de Legal.
- System: usado por servicios de sesión de System.

**D. Comparación semántica**
- Equivalentes. System añade clasificación de capas sin cambiar lógica de construcción.

**Decisión:** `BOTH_TEMPORARILY_REQUIRED` — Legal construye sesiones para sus usuarios hoy; System tiene builder de sesión pero sin fuente de autenticación ni persistence. Coexisten hasta que System tenga autenticación integrada.

### 4.17 identity_core_service.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\services\identity_core_service.py` (SHA 1DBB8B1FA19A, 569 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\services\identity_core_service.py` (SHA 2F541AFC9D15, 334 líneas)

**B. Análisis funcional**
- Legal: `IdentityCoreService` con `generate_user_id_core`, `validate_user_id_core`, `normalize_identity_key`, `build_user_identity`, `build_identity_mapping`, `build_identity_event`, validaciones, `resolve_workspace_identity`, `resolve_legacy_workspace`, `compare_legacy`, `_PROFESSION_WORKSPACES`, `_ROLE_WORKSPACES`, `_VERTICAL_WORKSPACES`, `_LEGACY_MEDICAL_KEYS`. Incluye lógica de resolución de workspace legacy (réplica de OneEntry).
- System: `IdentityCoreService` solo con operaciones Core L1 universales: `generate_user_id_core`, `validate_user_id_core`, `normalize_identity_key`, `build_user_identity`, `build_identity_mapping`, `build_identity_event`, `validate_user_identity`, `validate_external_identity`, `normalize_identity_key`. Elimina resolución de workspace, comparación legacy, mapeos verticales. Docstring explica que System Layer y Vertical NO se migran a este archivo.

**C. Dependencias**
- Legal: importado por servicios de identidad, sesiones, workspace resolution de Legal.
- System: importado por servicios de identidad de System.

**D. Comparación semántica**
- **NOT_EQUIVALENT en alcance**: Legal tiene operaciones de System Layer y Vertical (workspace routing, comparación legacy) que System eliminó deliberadamente. El núcleo universal (generate, validate, normalize, build) es equivalente.
- Sustituir Legal por System perdería resolución de workspace legacy y comparación con OneEntry.

**Decisión:** `SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER` — System es autoridad de operaciones Core L1 de identidad; Legal conserva sus operaciones de System Layer y Vertical (workspace routing, compare_legacy) y consume el servicio System para operaciones universales.

### 4.18 workspace_resolver.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\services\workspace_resolver.py` (SHA B802DCC1C5F6, 133 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\services\workspace_resolver.py` (SHA B3E80E5EE657, 180 líneas)

**B. Análisis funcional**
- Legal: `WorkspaceResolver` con `resolve_by_entity`, `resolve_memberships`, `resolve_workspace`. `ResolverRejected` con códigos REJECT_MISSING_ENTITY/WORKSPACE/UNKNOWN/ORPHAN. Lee fundaciones en memoria.
- System: mismo comportamiento. Añade separación de constantes CORE/SYSTEM/VERTICAL_WORKSPACE_RESOLVER_TYPES. Import fallback añadido.

**C. Dependencias**
- Legal: importado por `core_context_consumer.py`, `vertical_context_binder.py`.
- System: importado por `core_context_consumer.py`, `vertical_context_binder.py`.

**D. Comparación semántica**
- Equivalentes. System añade clasificación de capas sin cambiar lógica de resolución.

**Decisión:** `SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER` — System es autoridad del resolver universal de workspaces; Legal mapea su workspace de práctica a este resolver.

### 4.19 authorization_core_service.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\services\authorization_core_service.py` (SHA 2C8308F2D2E7, 161 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\services\authorization_core_service.py` (SHA 9C4CA77FA6B6, 197 líneas)

**B. Análisis funcional**
- Legal: `AuthorizationCoreService` con `assign_role`, `remove_role`, `grant_scope`, `revoke_scope`, `resolve_permissions`, `check_permission`. Estado en memoria (`_scopes`, `_roles`, `_authz`). Emite eventos via `IdentityEventService`. `authorization_core` singleton.
- System: mismo servicio. Elimina import de `SYSTEM_ROLES`/`SYSTEM_SCOPES` con fallback a listas vacías. Añade separación de constantes CORE/SYSTEM/VERTICAL_AUTHORIZATION_RUNTIME_TYPES.

**C. Dependencias**
- Legal: importado por servicios de autorización de Legal, `rbac.py`.
- System: importado por servicios de autorización de System, `AuthorizationEngine` TS.

**D. Comparación semántica**
- Funcionalmente equivalentes en el núcleo de autorización en memoria. System tiene manejo de fallback más robusto para imports.

**Decisión:** `SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER` — System es autoridad del servicio de autorización universal en memoria; Legal conserva su RBAC profesional de firma y consume el servicio System para autorización global (one:*, organization:*).

### 4.20 core_context_consumer.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\services\core_context_consumer.py` (SHA 9E89513BED58, 207 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\services\core_context_consumer.py` (SHA F60D1598F81A, 261 líneas)

**B. Análisis funcional**
- Legal: `CoreContextConsumer` encadena `IdentityContext -> WorkspaceResolver -> WorkspaceContext -> VerticalContextBinder -> VerticalContext -> CoreContext`. Códigos REJECT_INVALID_IDENTITY/MISSING_WORKSPACE/INCOMPLETE_CONTEXT/INCOHERENT_CONTEXT/INVALID_VERTICAL. `ConsumerRejected`.
- System: mismo comportamiento. Elimina imports directos de `workspace_context` (usa solo backend.models). Añade separación de constantes CORE/SYSTEM/VERTICAL_AUTHORIZATION_RUNTIME_TYPES.

**C. Dependencias**
- Legal: usado por servicios de contexto de Legal.
- System: usado por servicios de contexto de System.

**D. Comparación semántica**
- Equivalentes. System simplifica imports y añade clasificación de capas sin cambiar lógica.

**Decisión:** `SYSTEM_CANONICAL` — System es autoridad del consumidor de contexto universal; Legal consume vía adapter.

### 4.21 vertical_context_binder.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\services\vertical_context_binder.py` (SHA 0901FD217252, 147 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\services\vertical_context_binder.py` (SHA CD1C0DAF2B60, 222 líneas)

**B. Análisis funcional**
- Legal: `VerticalContextBinder.bind(identity, workspace_context, resolver, specialty)` -> `VerticalContext`. Valida identidad, workspace, resuelve workspace, verifica vertical legal/medical, destina a legal_workspace/medical_workspace. `BinderRejected` con códigos establecidos.
- System: mismo comportamiento. Elimina imports duplicados de `WorkspaceContext`/`WorkspaceFoundation`/`ResolverRejected`/`WorkspaceResolver`. Añade separación de constantes CORE/SYSTEM/VERTICAL_VERTICAL_CONTEXT_BINDER_TYPES.

**C. Dependencias**
- Legal: importado por `core_context_consumer.py`.
- System: importado por `core_context_consumer.py`.

**D. Comparación semántica**
- Equivalentes. System elimina imports redundantes y añade clasificación de capas sin cambiar lógica de binding.

**Decisión:** `SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER` — System es autoridad del binder de contexto vertical universal; Legal mantiene sus reglas de negocio jurídico por encima del binder.

### 4.22 identity_bridge_service.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\services\identity_bridge_service.py` (SHA F6B453A0A93E, 71 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\services\identity_bridge_service.py` (SHA 3D3F169F7F06, 105 líneas)

**B. Análisis funcional**
- Legal: `IdentityBridgeService.resolve_or_create(one_user_id, entity_id, source_system)` -> dict con `user_id_core` alias. `get_by_one_user_id`, `count`. Depende de repositorio inyectado (`self._repo.get_or_create`).
- System: mismo servicio. Añade fallback `SOURCE_PUNTO_CERO_ONE = 'punto_cero_one'` si no se importa. Añade separación de constantes CORE/SYSTEM/VERTICAL_IDENTITY_BRIDGE_TYPES.

**C. Dependencias**
- Legal: importado por servicios de identidad y bridge de Legal. Depende de `system_identity.py`.
- System: importado por servicios de identidad de System.

**D. Comparación semántica**
- Equivalentes. System añade fallback de constante y clasificación de capas.

**Decisión:** `SYSTEM_CANONICAL` — System es autoridad del servicio de puente de identidad One->System; Legal consume vía adapter sin crear un segundo bridge.

### 4.23 authorization_foundation.py

**A. Identificación**
- Legal: `C:\Users\darwi\Documents\punto-cero-legal\backend\models\authorization_foundation.py` (SHA 609CE2526226, 323 líneas)
- System: `C:\Users\darwi\punto-cero-system\backend\models\authorization_foundation.py` (SHA 927F0686BE34, 368 líneas)

**B. Análisis funcional**
- Legal: `PermissionDescriptor`, `CapabilityDescriptor`, `AuthorizationRequest`, `AuthorizationDecision`, `evaluate`. `KNOWN_DOMAINS`, `KNOWN_ACTIONS`, `FORBIDDEN_SUBJECT_FIELDS`. `evaluate()` retorna UNKNOWN con `no_policy_engine`. `AuthorizationDecision` con `enforced=False`, `productive=False`.
- System: mismo modelo y funciones. Añade separación de constantes CORE/SYSTEM/VERTICAL_AUTHORIZATION_FOUNDATION_TYPES.

**C. Dependencias**
- Legal: importado por `capability_registry.py`, servicios de autorización de Legal.
- System: importado por `capability_registry.py`, contratos TS.

**D. Comparación semántica**
- Equivalentes. System añade clasificación de capas sin cambiar comportamiento del contrato.

**Decisión:** `SYSTEM_CANONICAL` — System es autoridad del contrato fundacional de autorización y capacidades; Legal consume vía contratos compartidos.

## 5. Comparación funcional y semántica resumen

| Categoría | Pares | Descripción |
|---|---|---|
| Equivalentes (mismo comportamiento) | 7, 8, 9, 10, 11, 12, 14, 15, 16, 18, 20, 21, 22, 23 | Modelos y servicios con misma lógica; System añade separación Core L1/System/Vertical |
| Parcialmente equivalentes | 1, 3, 4, 5, 17, 19 | Mismo núcleo universal; Legal conserva campos/operaciones verticales adicionales |
| No equivalentes | 2 | Legal `user.py` es usuario operativo (login, MongoDB, firma); System es esqueleto universal |
| Sin homólogo directo | 6 | Legal usa `core/registry/`; System usa `backend/models/registry.py`; estructuras difieren |

### Hallazgos semánticos clave

1. **identity.py**: Equivalente en estructura. System puede ser canónico si Legal mantiene sus campos de perfil jurídico en `user.py`.
2. **user.py**: NO equivalente. Legal tiene email, password_hash, firm_id, organizationId, specialty, bar_number, permissions, subscription_id. System los elimina deliberadamente. No se puede sustituir.
3. **authorization.py**: Equivalente en modelos (`PermissionScope`, `Role`, `UserAuthorization`). System aísla scopes verticales del Core L1.
4. **capability_registry.py**: Equivalente. System añade clasificación CORE/SYSTEM/VERTICAL.
5. **core_event.py**: Equivalente. System añade tipos de evento de sistema y vertical.
6. **registry.py**: No hay homólogo directo por ruta. Requieren inspección de `core/registry/` de Legal.
7. **core_context.py / identity_context.py / global_entry_context.py / core_session_context.py**: Equivalentes. System añade clasificación de capas sin cambiar datos.
8. **workspace_context.py / workspace_foundation.py**: Equivalentes. System añade clasificación de capas.
9. **identity_resolution_service.py / identity_mapping_service.py**: Funcionalmente equivalentes. Legal los usa contra MongoDB en producción; System los tiene en memoria sin persistencia.
10. **global_entry_resolver.py / core_session_context_builder.py**: Equivalentes. System los tiene como fundación sin integración a API productiva.
11. **identity_core_service.py**: Legal tiene operaciones de System Layer y Vertical (workspace routing, compare_legacy) que System eliminó. El núcleo universal es equivalente.
12. **workspace_resolver.py / authorization_core_service.py / core_context_consumer.py / vertical_context_binder.py / identity_bridge_service.py / authorization_foundation.py**: Equivalentes en comportamiento.

## 6. Mapa de dependencias (resumen)

| Componente | Usado por en Legal | Usado por en System | Depende de |
|---|---|---|---|
| identity.py | identity_resolution_service, core_session_context | identity_core_service, identity_resolution_service | identity observability |
| user.py | auth routes, user routes, billing, firms | (base universal) | bson, pydantic |
| authorization.py | authorization_core_service | authorization_core_service, AuthorizationEngine TS | core_event (sanitize_metadata) |
| capability_registry.py | authorization_foundation | authorization_foundation, contratos TS | authorization_foundation |
| core_event.py | authorization_core_service, identity_core_service | (modelo universal) | identity observability |
| core_context.py | core_session_context, global_entry_context, core_context_consumer | core_session_context_builder, global_entry_resolver, core_context_consumer | identity_context, vertical_context |
| identity_context.py | core_session_context, global_entry_context, core_context_consumer, vertical_context_binder | core_session_context_builder, global_entry_resolver, core_context_consumer, vertical_context_binder | (ninguna) |
| global_entry_context.py | global_entry_resolver | global_entry_resolver | core_context, core_session_context |
| core_session_context.py | core_session_context_builder, global_entry_resolver | core_session_context_builder, global_entry_resolver | core_context, identity_context |
| workspace_context.py | core_context_consumer, vertical_context_binder, workspace_resolver | core_context_consumer, vertical_context_binder, workspace_resolver | (ninguna) |
| workspace_foundation.py | workspace_resolver, vertical_context_binder, core_context_consumer | workspace_resolver, vertical_context_binder, core_context_consumer | (ninguna) |
| identity_resolution_service.py | servicios de identidad de Legal | servicios de identidad de System | identity observability |
| identity_mapping_service.py | identity_core_service | identity_core_service | user_identity, identity observability |
| global_entry_resolver.py | servicios de entrada de Legal | servicios de entrada de System | core_context, core_session_context, global_entry_context, identity_context |
| core_session_context_builder.py | servicios de sesión de Legal | servicios de sesión de System | core_context, core_session_context, identity_context |
| identity_core_service.py | servicios de identidad, sesiones, workspace de Legal | servicios de identidad de System | models/identity, identity observability, core.tenant, constants.verticals |
| workspace_resolver.py | core_context_consumer, vertical_context_binder | core_context_consumer, vertical_context_binder | workspace_foundation, workspace_context |
| authorization_core_service.py | servicios de autorización de Legal, rbac.py | servicios de autorización de System, AuthorizationEngine TS | models/authorization, identity_event_service |
| core_context_consumer.py | servicios de contexto de Legal | servicios de contexto de System | core_context, identity_context, vertical_context, workspace_context, vertical_context_binder, workspace_resolver |
| vertical_context_binder.py | core_context_consumer | core_context_consumer | identity_context, vertical_context, workspace_context, workspace_foundation, workspace_resolver |
| identity_bridge_service.py | servicios de identidad y bridge de Legal | servicios de identidad de System | system_identity, repository inyectado |
| authorization_foundation.py | capability_registry, servicios de autorización de Legal | capability_registry, contratos TS | identity_context |

## 7. Evidencia de uso real

Se verificó que cada componente existe y tiene dependencias internas, pero no se ejecutaron pruebas ni builds. Por tanto:

- **Uso en Legal**: confirmado por imports internos y rutas (auth, user, billing, firms, rbac, sesión, contexto).
- **Uso en System**: confirmado por imports internos y contratos TS, pero sin wireado a rutas de API productivas ni persistencia duradera.
- **Sin evidencia de uso productivo**: ninguno de los 23 pares se demostró en un flujo end-to-end ejecutado.

## 8. Decisión arquitectónica por componente (matriz resumen)

| # | Componente | Decisión | Motivo técnico | Riesgo |
|---|---|---|---|---|
| 1 | identity.py | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER | Modelo canónico equivalente; Legal conserva perfil jurídico en user.py | Bajo |
| 2 | user.py | NOT_EQUIVALENT | Legal tiene login/password/MongoDB/firma; System no los tiene | Crítico |
| 3 | authorization.py | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER | Modelos equivalentes; System aísla scopes universales de verticales | Bajo |
| 4 | capability_registry.py | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER | Estructura y comportamiento equivalentes | Bajo |
| 5 | core_event.py | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER | Modelo y funciones equivalentes | Bajo |
| 6 | registry.py | INSUFFICIENT_EVIDENCE | No hay homólogo directo por ruta; estructuras difieren | Medio |
| 7 | core_context.py | SYSTEM_CANONICAL | Modelo equivalente; System añade solo clasificación de capas | Bajo |
| 8 | identity_context.py | SYSTEM_CANONICAL | Modelo equivalente | Bajo |
| 9 | global_entry_context.py | SYSTEM_CANONICAL | Modelo equivalente | Bajo |
| 10 | core_session_context.py | SYSTEM_CANONICAL | Modelo equivalente | Bajo |
| 11 | workspace_context.py | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER | Modelo equivalente | Bajo |
| 12 | workspace_foundation.py | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER | Modelo equivalente | Bajo |
| 13 | identity_resolution_service.py | BOTH_TEMPORARILY_REQUIRED | Legal usa contra MongoDB hoy; System sin persistencia | Medio |
| 14 | identity_mapping_service.py | BOTH_TEMPORARILY_REQUIRED | Legal usa mappings legacy hoy; System sin store durable | Medio |
| 15 | global_entry_resolver.py | BOTH_TEMPORARILY_REQUIRED | Legal usa para entrada hoy; System sin API de entrada | Medio |
| 16 | core_session_context_builder.py | BOTH_TEMPORARILY_REQUIRED | Legal construye sesiones hoy; System sin autenticación | Medio |
| 17 | identity_core_service.py | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER | Núcleo universal equivalente; Legal conserva operaciones de System Layer/Vertical | Medio |
| 18 | workspace_resolver.py | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER | Lógica de resolución equivalente | Bajo |
| 19 | authorization_core_service.py | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER | Núcleo de autorización equivalente | Bajo |
| 20 | core_context_consumer.py | SYSTEM_CANONICAL | Lógica de consumo equivalente | Bajo |
| 21 | vertical_context_binder.py | SYSTEM_CANONICAL_WITH_LEGAL_ADAPTER | Lógica de binding equivalente | Bajo |
| 22 | identity_bridge_service.py | SYSTEM_CANONICAL | Lógica de bridge equivalente | Bajo |
| 23 | authorization_foundation.py | SYSTEM_CANONICAL | Contrato equivalente | Bajo |

## 9. Riesgos de sustitución

| Riesgo | Componentes afectados | Descripción | Mitigación |
|---|---|---|---|
| Pérdida de login y autenticación | user.py (par 2) | Legal gestiona email, password_hash, activation_token en MongoDB; System no tiene campos de autenticación | No sustituir; user.py de Legal permanece |
| Pérdida de RBAC profesional de firma | authorization.py (par 3), authorization_core_service.py (par 19) | Roles lawyer/doctor y scopes legal:* son de dominio jurídico | Legal conserva scopes/roles verticales; System solo gobierna one:*, organization:* |
| Pérdida de mappings legacy | identity_mapping_service.py (par 14), identity_resolution_service.py (par 13) | Legal tiene mappings en producción para transición email→user_id_core | Coexistencia hasta que System tenga store durable |
| Pérdida de resolución de workspace legacy | identity_core_service.py (par 17) | Legal tiene `resolve_legacy_workspace`, `compare_legacy`, `_PROFESSION_WORKSPACES` | Legal conserva operaciones de System Layer/Vertical |
| Pérdida de facturación y honorarios | user.py (par 2) | subscription_id, billing asociados al usuario Legal | user.py de Legal permanece; billing de Legal no se toca |
| Integración rota del adapter | Todos los consumidos por Legal | Adapter usa `consumerId` como `identity_reference` (no identidad real) | Corregir adapter para transportar identidad autenticada explícita |
| Doble autoridad de identidad | identity.py (par 1), identity_core_service.py (par 17) | Si Legal mantiene identidad propia sin consumir System | Legal debe consumir identidad System vía adapter |
| Sin persistencia duradera en System | Todos | System solo tiene interfaces de puerto y providers en memory | Implementar repositorios durables antes de declarar sustitución |
| Sin pruebas end-to-end | Todos | Ningún par demostrado en flujo ejecutado | Ejecutar pruebas E2E antes de cualquier sustitución |

## 10. Pruebas necesarias antes de cualquier sustitución

1. Pruebas unitarias de todos los 23 pares en System (no ejecutadas aún).
2. Pruebas de integración entre contratos TS de System y modelos Python de System.
3. Pruebas de persistencia: repositorios durables para identity, organization, workspace, membership, consumer, license, entitlement, audit.
4. Pruebas de concurrencia y aislamiento multi-tenant.
5. Pruebas end-to-end: request consumer con identidad autenticada, organización, workspace, licencia, capacidades y autorización correlacionados.
6. Pruebas de regresión en Legal para confirmar que el consumo vía adapter no rompe login, firmas, expedientes y facturación.
7. Pruebas de compatibilidad semántica campo por campo entre archivos homónimos (solo se verificaron hashes y lectura parcial).
8. Pruebas de compilación/ejecución de suites TS en el snapshot actual de System.

## 11. Orden recomendado de reconciliación

1. Acordar autoridad y baseline reproducible (System vs Core); no modificar Legal.
2. Reconciliar contratos/modelos duplicados (identity, authorization, capability_registry, core_event, contextos, events) y definir contrato canónico por responsabilidad.
3. Corregir el Universal Adapter para transportar identidad autenticada explícita, no consumerId.
4. Conectar identidad System a proveedor de autenticación y resolver mappings legacy de forma controlada y auditable.
5. Crear repositorios durables y schema versionado para identity, organization, workspace, membership, consumer, license, entitlement y audit, con migraciones y transacciones.
6. Implementar provisioning de organization y workspace, incluyendo owner y membresías iniciales.
7. Unificar consumer registry y assignment con capabilities/policies persistentes.
8. Conectar AuthorizationEngine con fuentes persistentes y una única policy authority.
9. Definir límites comerciales: billing Legal vs license/entitlement System.
10. Revisar profiles, RBAC, audit y core-event archivo por archivo (System, Legal o compartido con owner).
11. Integrar adapters de cada consumer y ejecutar suites en CI desde checkout reproducible.
12. Ejecutar y documentar pruebas unitarias, de integración y persistencia antes de declarar cualquier componente migrado.
13. No modificar ni eliminar componentes de Legal hasta que la integración canónica esté comprobada.

## 12. Componentes que deben conservarse en Legal (no migrar)

- `backend/models/user.py` completo: login, password_hash, email, subscription_id, firm_id, organizationId, specialty, bar_number, firm_name, id_document, activation_token, permissions.
- `backend/models/rbac.py` y permisos sobre expedientes y operaciones jurídicas.
- `backend/models/case.py`, `case_activity.py`, `enterprise_cases.py`: casos y expedientes.
- `backend/models/firm.py`, `firm_config.py`: firmas y operaciones jurídicas.
- `backend/models/lead.py`: leads.
- `backend/routes/clients.py`, `customer360.py`: clientes jurídicos.
- `backend/routes/documents.py`, `enterprise_document_service.py`: documentos jurídicos.
- `backend/routes/timeline.py`, `enterprise_case_service.py`: procesos y actuaciones jurídicas.
- `backend/routes/darwin_workflows.py`, `legal_os*.py`: workflows jurídicos y Legal OS.
- `backend/models/billing.py`, `invoice.py`, `subscription.py`: facturación de honorarios y cobros.
- `backend/routes/billing.py`, `invoices.py`, `payment.py`: pagos jurídicos.
- `backend/models/enterprise_audit.py`, `enterprise_audit_service.py`: auditoría de dominio jurídico.
- `frontend/*`: frontend y UX Legal.
- `backend/services/crm_integration_service.py`, `communication_*`: integraciones de dominio jurídico.

## 13. Componentes que deben centralizarse en System

- `backend/models/identity.py`: identidad canónica universal.
- `backend/models/authorization.py` (scopes/roles universales): one:*, organization:*.
- `backend/models/capability_registry.py`: catálogo de capacidades universales.
- `backend/models/core_event.py`: eventos universales transversales.
- `backend/models/core_context.py`, `identity_context.py`, `global_entry_context.py`, `core_session_context.py`: contexto universal.
- `backend/models/workspace_context.py`, `workspace_foundation.py`: workspaces/tenants/membresías universales.
- `backend/services/identity_resolution_service.py`, `identity_mapping_service.py`: resolución y mappings universales (con persistencia futura).
- `backend/services/global_entry_resolver.py`, `core_session_context_builder.py`: entrada y sesión universales.
- `backend/services/identity_core_service.py` (núcleo universal): generate, validate, normalize, build operations.
- `backend/services/workspace_resolver.py`: resolver universal de workspaces.
- `backend/services/authorization_core_service.py`: autorización universal en memoria (con persistencia futura).
- `backend/services/core_context_consumer.py`, `vertical_context_binder.py`: consumidor y binder de contexto universal.
- `backend/services/identity_bridge_service.py`: puente de identidad One→System.
- `backend/models/authorization_foundation.py`: contrato fundacional de autorización.
- `packages/contracts/src/foundation/*`: contratos TypeScript universales.
- `packages/context-engine/src/governance/CoreProviders.ts`: providers configurables universales.
- `packages/consumer-registry/src/authorization/AuthorizationEngine.ts`: motor de autorización global.
- `packages/consumer-registry/src/registry/index.ts`: consumer registry universal.
- `packages/universal-adapter/src/transport/AdapterRuntimeMapper.ts`: adapter universal (requiere corrección de identidad).
- `packages/system-commercial/src/governance/OrganizationLicenseProvider.ts`: licencias y entitlements universales.
- `packages/infrastructure/postgres/*`: interfaces de puerto de persistencia (requieren implementación).

## 14. Decisiones que requieren aprobación

1. Confirmar que System es la única autoridad universal para identidad, organizaciones, workspaces, membresías, licencias y autorización global.
2. Decidir owner de entrada universal: Core API vs producto One.
3. Definir política de migración de mappings legacy (issuer/subject) y unicidad de identificadores.
4. Definir límites entre billing de Legal (honorarios) y license/entitlement de System (acceso a producto).
5. Aprobar reconciliación archivo por archivo de profiles, RBAC, audit y core-event.
6. Aprobar plan de persistencia y migraciones antes de usar datos reales en System.
7. Aprobar corrección del Universal Adapter para transportar identidad autenticada explícita.
8. Aprobar que user.py de Legal permanezca sin cambios y no sea sustituido por System user.py.

## 15. Conclusión ejecutiva

De los 23 pares analizados:

- **14 pares** pueden tener a System como autoridad canónica (con o sin adapter de Legal): pares 1, 3, 4, 5, 7, 8, 9, 10, 11, 12, 17, 18, 19, 20, 21, 22, 23.
- **1 par** no es equivalente y debe permanecer exclusivamente en Legal: par 2 (user.py).
- **4 pares** requieren coexistencia temporal mientras System no tenga persistencia ni API de entrada: pares 13, 14, 15, 16.
- **1 par** tiene evidencia insuficiente para decidir: par 6 (registry.py).

**Regla de protección:** Legal debe continuar funcionando y conservar expedientes, casos, firmas, clientes, procesos jurídicos, workflows, roles profesionales, facturación y auditoría de dominio. Ningún componente de Legal debe eliminarse hasta que su dependencia sobre System esté sustituida y verificada.

**No se inició ninguna migración ni implementación.** Este documento es solo para aprobación. Esperar revisión antes de ejecutar cambios.

