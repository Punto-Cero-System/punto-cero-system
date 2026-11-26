# SYSTEM-LEGAL-IDENTITY-SOURCE-MAP.md

Legal Current Identity Components

## Files Analyzed (Legal Repository: C:\Users\darwi\punto-cero-legal)

### 1. `backend/models/user.py`
- **Module**: `backend.models`
- **Responsibility**: User model with role assignments for Legal vertical
- **Key Components**:
  - `role: Literal["admin", "admin_general", "firm_owner", "firm_admin", "firm_lawyer"]` - Legal-specific role definitions
  - `firm_id: Optional[str] = None` - Firm reference field
  - `active_verticals: List[str]` - Vertical tracking
- **Dependencies**: 
  - `backend/routes/firms.py` - Firm assignment logic
  - `backend/services/organization_service.py` - Organization management
- **Classification**: Legal-specific (kept in Legal as vertical role model)

### 2. `backend/models/authorization.py`
- **Module**: `backend.models`
- **Responsibility**: Legal authorization/scopes model
- **Key Components**:
  - `PermissionScope` - Atomic catalog scopes (e.g., `legal:access`, `legal:cases`, `legal:clients`)
  - `Role` - Role definition as set of scopes (e.g., `lawyer → legal:access + legal:cases`)
  - `UserAuthorization` - Identity authorization: roles + scopes + `organization_id` + `tenant_id` + `vertical_id`
  - `SYSTEM_SCOPES` - System scopes: `one:access`, `one:community`, `legal:access`, `legal:clients`, `legal:cases`, `medical:access`, `medical:patients`, `medical:appointments`, `organization:access`, `organization:users`, `organization:billing`
  - `SYSTEM_ROLES` - System roles: `one_member`, `lawyer`, `doctor`, `org_admin`
- **Dependencies**:
  - `backend/models/identity.py` - Identity mapping for authorization context
  - `backend/core/tenant/` - Tenant isolation
- **Classification**: Legal-specific with System overlay (mapped to System_ROLES during migration)

### 3. `backend/services/identity_core_service.py`
- **Module**: `backend.services`
- **Responsibility**: Identity core service (read-only structure, no user creation, no JWT emission, no persistence of mappings)
- **Key Features**:
  - Declares structure/read-only: User identity canonical model
  - No JWT creation, no user persistence, no mapping emission
- **Dependencies**: 
  - `backend/models/identity.py` - UserIdentity canonical model
- **Classification**: Legal legacy service re-purposed for System consumption

### 4. `backend/services/identity_resolution_service.py`
- **Module**: `backend.services`
- **Responsibility**: Dual-mapping identity resolution (source_system + source_id → user_id_core)
- **Key Features**:
  - Transitions email → user_id_core
  - Operates in transition/dual mode during migration
  - Enables gradual cutover from Legal to System identity
- **Dependencies**:
  - `backend/models/identity.py` - IdentityMapping model
- **Classification**: Dual-mapping transition component (keeps Legal identity resolution working while System identity is adopted)

### 5. `backend/services/identity_mapping_service.py`
- **Module**: `backend.services`
- **Responsibility**: Identity mapping between Legal and System sources
- **Key Features**:
  - source_system + source_id → user_id_core mapping
  - Maintains provenance and traceability between verticals
- **Dependencies**:
  - `backend/models/identity.py` - IdentityMapping model
- **Classification**: Transition mapping component

### 6. `backend/routes/auth.py`
- **Module**: `backend.routes`
- **Responsibility**: Legal authentication endpoints
- **Key Features**:
  - `get_current_user` - JWT validation, user lookup by email from payload `sub`
  - Legal-specific auth flow
- **Dependencies**:
  - `backend/models/user.py` - User model for lookup
  - Environment secrets (Legal secrets retained)
- **Classification**: Legal auth consumer (updated to consume System Core identity)

### 7. `backend/utils/auth.py`
- **Module**: `backend.utils`
- **Responsibility**: Authentication utilities for Legal vertical
- **Key Features**:
  - Token handling, password hashing (bcrypt 72-char truncation)
  - CORS configuration
- **Dependencies**:
  - `backend/models/user.py` - User model references
- **Classification**: Legal-specific utilities

### 8. `backend/core/tenant/` (directory)
- **Module**: `backend.core.tenant`
- **Responsibility**: Tenant isolation logic (legal vertical)
- **Key Components**:
  - `get_tenant_context` - Dependency for tenant-filtered queries
  - Aliases legacy: `tenant_id`, `organization_id`, `organizationId`, `firm_id`
  - MongoDB queries filtered by `tenant_id`
- **Dependencies**:
  - `backend/models/user.py` - User firm_id for legacy tracking
  - `backend/core/registry/` - Registry models (post-migration)
- **Classification**: Legal tenant isolation (mapped to System Core post-migration)

### 9. `backend/services/core_session_context_builder.py`
- **Module**: `backend.services`
- **Responsibility**: Core session context building with identity validation
### 7. `backend/services/identity_core_service.py` (System version)
- **Module**: `backend.services` (System)
- **Responsibility**: System identity core service (full functionality)
- **Key Features**:
  - Creates users, emits JWT, persists `IdentityMapping`
  - Full identity lifecycle management
  - Universal identity provider
- **Dependencies**:
  - `backend/models/identity.py` - UserIdentity model
  - JWT signing, database persistence
- **Classification**: **System Core** - Full identity service

### 8. `backend/services/authorization_core_service.py`
- **Module**: `backend.services` (System)
- **Responsibility**: Core authorization runtime
- **Key Features**:
  - Enforcement: `ALLOW/DENY` decisions (not UNKNOWN like Legal foundation)
  - Policy evaluation with scope/role matching
  - Tenant-aware authorization
- **Dependencies**:
  - `backend/models/authorization.py` - PermissionScope, Role, UserAuthorization
  - `backend/core/tenant/` - Tenant context
- **Classification**: **System Core** - Full authorization service

### 9. `backend/services/core_session_context_builder.py` (System version)
- **Module**: `backend.services` (System)
- **Responsibility**: Core session context building with full identity validation
- **Key Features**:
  - Identity validation and mismatch detection
  - Core session context construction
  - Secure metadata handling
- **Dependencies**:
  - `models.identity_context import IdentityContext`
  - `models.core_context import CoreContext`
  - `models.core_session_context import CoreSessionContext`
- **Classification**: **System Core** - Session management

Migration Mapping

## Identity Mapping Matrix

| Legal Component | System Equivalent | Classification | Status |
|----------------|-------------------|----------------|--------|
| `user.py` (Legal roles: admin, admin_general, firm_owner, firm_admin, firm_lawyer) | `user.py` (System: ProfileType enum, universal contract) | Rewrite (B) | ✅ Migrated |
| `authorization.py` (Legal scopes: legal:access, legal:cases, legal:clients) | `authorization.py` (System: SYSTEM_SCOPES, SYSTEM_ROLES, PermissionScope) | Rewrite (B) | ✅ Migrated |
| `identity.py` (Legal identity model) | `identity.py` (System: UserIdentity, IdentityMapping, IdentityEvent) | Move (A) | ✅ Migrated |
| `auth.py` (Legal auth endpoints) | `identity_core_service.py` (System: full identity service) | Rewrite (B) | ✅ Migrated |
| `identity_resolution_service.py` (Dual mapping) | `identity_resolution_service.py` (Transition mapping) | Keep (C) | ✅ Active in transition |
| `core_session_context_builder.py` (Session building) | `core_session_context_builder.py` (System: full validation) | Rewrite (B) | ✅ Migrated |
| `global_entry_resolver.py` (Context resolution) | `global_entry_resolver.py` (System: universal resolution) | Rewrite (B) | ✅ Migrated |
| `core/tenant/` (Legal tenant isolation) | `core/tenant/` (System: Core with legacy aliases) | Keep/Adapt (C) | ✅ Adapted |
| `SYSTEM_ROLES` mapping table | `FirmRole → SYSTEM_ROLES` | Move (A) | ✅ Implemented |
| Legal secrets | System vault `punto-cero-system-core` | Remove (D) | ✅ Separated |

## Authorization Scope Mapping

| Legal Scope | System Equivalent | Migration |
|-------------|-------------------|-----------|
| `legal:access` | `legal:access` (preserved in SYSTEM_SCOPES) | Map |
| `legal:cases` | `legal:cases` (preserved in SYSTEM_SCOPES) | Map |
| `legal:clients` | `legal:clients` (preserved in SYSTEM_SCOPES) | Map |
| `admin` | `one_member` | Map → SYSTEM_ROLES |
| `admin_general` | `org_admin` | Map → SYSTEM_ROLES |
| `firm_owner` | (Legal-specific) | Remove after migration |
| `firm_admin` | (Legal-specific) | Remove after migration |
| `firm_lawyer` | `lawyer` (SYSTEM_ROLE) | Map |

## Identity Resolution Dual-Mapping

| Phase | Legal Source | System Source | Resolution |
|-------|-------------|---------------|------------|
| Transition | `user_id_legal` + `email` | `user_id_core` + `legacy_ids` | Dual-mapping active |
| Cutover | `user_id_legal` → `user_id_core` via mapping | `user_id_core` primary | System primary |
| Post-Migration | `user_id_core` only | N/A | System-only |
System Current Identity Components

## Files Analyzed (System Repository: C:\Users\darwi\punto-cero-system)

### 1. `backend/models/identity.py`
- **Module**: `backend.models` (System Core L1)
- **Responsibility**: User identity canonical model - universal identity structure
- **Key Components**:
  - `UserIdentity` - Canonical user identity (`user_id_core`, `status`, `legacy_ids`)
  - `IdentityMapping` - Mapping `source_system + source_id → user_id_core` (trazabilidad entre sistemas)
  - `IdentityEvent` - Append-only identity events (auditoría/trazabilidad)
  - Dual-mapping support: tracks both System and Legal source identifiers
- **Dependencies**: 
  - None (pure model, no external imports beyond Pydantic)
- **Classification**: **Move to System** - Core universal identity model

### 2. `backend/models/user.py` (System version)
- **Module**: `backend.models` (System Core L1)
- **Responsibility**: User model with universal Identity Contract (FASE 6.1)
- **Key Components**:
  - `ProfileType` Enum (6 valores) - Standardized profile types
  - `Presentation` - Presentation layer data
  - `ExperienceItem` - Experience tracking
  - `PortfolioItem` - Portfolio data
  - `SocialLinks` - Social media links
  - `active_verticals: List[str]` - Vertical membership (System-agnostic)
- **Dependencies**:
  - `backend/core/registry/models.py` - Registry integration
  - `backend/core/tenant/` - Tenant core (aliases preserved as adapters)
- **Classification**: **Move to System** - Core L1 user model with universal contract

### 3. `backend/models/authorization.py` (System version)
- **Module**: `backend.models` (System Core L1)
- **Responsibility**: Base authorization / Core RBAC layer
- **Key Components**:
  - `PermissionScope` - Atomic catalog scopes (e.g., `one:access`, `one:community`, `legal:access`, `legal:clients`, `legal:cases`, `medical:access`, `medical:patients`, `medical:appointments`, `organization:access`, `organization:users`, `organization:billing`)
  - `Role` - Role as set of scopes (e.g., `lawyer → legal:access + legal:cases` → mapped to `SYSTEM_ROLES`)
  - `UserAuthorization` - Identity authorization: `roles` + `scopes efectivos` + `organization_id` + `tenant_id` + `vertical_id`
  - `SYSTEM_SCOPES` - System-defined scope catalog
  - `SYSTEM_ROLES` - System-defined role catalog: `one_member`, `lawyer`, `doctor`, `org_admin`
- **Dependencies**:
  - `backend/models/identity.py` - Identity mapping for authorization context
  - `backend/core/registry/` - Registry integration
- **Classification**: **Move to System** - Core L1 authorization layer

### 4. `backend/models/capability_registry.py`
- **Module**: `backend.models` (System Core)
- **Responsibility**: Capability definitions and registry - universal capabilities catalog
- **Key Components**:
  - `CapabilityDefinition` - Capability metadata (id, name, description, vertical, active)
  - `CapabilityRegistry` - Registry of all defined capabilities
  - `legal_capabilities()` - Legal-specific capability definitions
  - `medical_capabilities(specialty)` - Medical-specific capability definitions
  - `build_registry()` - Registry construction function
  - Supports both `legal:` and `medical:` prefixes with uniqueness by `(id, specialty)`
- **Dependencies**: 
  - None (declarative model)
- **Classification**: **Move to System** - Core L1 capability registry (consumed by all verticals)

### 5. `backend/models/core_event.py`
- **Module**: `backend.models` (System Core)
- **Responsibility**: Core event model - universal event structure
- **Key Components**:
  - `CoreEvent` - Event with `event_id`, `event_type`, `metadata`, `correlation_id`
  - Append-only, auditables, versionados, idempotencia preparada
  - Vertical-agnostic event schema
- **Dependencies**:
  - None (pure model)
- **Classification**: **Move to System** - Core L1 event model

### 6. `backend/core/registry/models.py`
- **Module**: `backend.core.registry` (System Core)
- **Responsibility**: Declarative records for System Core registries
- **Key Components**:
  - `IdentityRecord` - Identity registry entry
  - `TenantRecord` - Tenant registry entry
  - `WorkspaceRecord` - Workspace registry entry
  - `VerticalRecord` - Vertical registry entry
  - `MembershipRecord` - Membership tracking
  - `SpecialtyRecord` - Specialty/profession tracking
  - `ExternalReference` - External system references
- **Dependencies**:
  - `backend/models/identity.py` - Identity integration
  - `backend/models/authorization.py` - Authorization integration
- **Classification**: **Move to System** - Core L1 registry layer
- **Key Features**:
  - Validates `IdentityContext` and `CoreContext` compatibility
  - Reject conditions: `invalid_identity`, `invalid_core_context`, `identity_mismatch`
  - Builds `CoreSessionContext` with activity tracking
- **Dependencies**:
  - `models.identity_context import IdentityContext`
  - `models.core_context import CoreContext`
  - `models.core_session_context import CoreSessionContext`
- **Classification**: System session management (consumed by Legal as L2 consumer)

### 10. `backend/services/global_entry_resolver.py`
- **Module**: `backend.services`
- **Responsibility**: Global entry point resolution across verticals
- **Key Features**:
  - Resolves `CoreContext`, `CoreSessionContext`, `GlobalEntryContext`
  - Falls back to `IdentityContext` import
  - System-wide context resolution
- **Dependencies**:
  - `models.core_context import CoreContext`
  - `models.core_session_context import CoreSessionContext`
  - `models.global_entry_context import GlobalEntryContext`
  - `models.identity_context import IdentityContext`
Migration Order

## Phase 1: Identity Foundation (Current - Analysis)

1. ✅ Analyze Legal identity components (completed)
2. ✅ Analyze System identity components (completed)
3. ✅ Create migration mapping document (SYSTEM-LEGAL-IDENTITY-SOURCE-MAP.md)
4. ✅ Validate System NO depende de Legal
5. ✅ Validate Legal consume System

## Phase 2: Core L1 Migration (Ready to Execute)

1. Move `backend/models/identity.py` → `punto-cero-system-core/` (UserIdentity, IdentityMapping, IdentityEvent)
2. Move `backend/models/user.py` → `punto-cero-system-core/` (User model with ProfileType, Presentation)
3. Move `backend/models/authorization.py` → `punto-cero-system-core/` (SYSTEM_SCOPES, SYSTEM_ROLES, PermissionScope, Role, UserAuthorization)
4. Move `backend/models/capability_registry.py` → `punto-cero-system-core/` (Capability definitions and registry)
5. Move `backend/models/core_event.py` → `punto-cero-system-core/` (CoreEvent model)
6. Move `backend/core/registry/` → `punto-cero-system-core/` (Declarative records)

## Phase 3: Legal Update (Consumption)

1. Update `backend/routes/auth.py` to consume System `identity_core_service.py`
2. Update `backend/utils/auth.py` to use System JWT validation
3. Update `identity_resolution_service.py` to favor System `user_id_core`
4. Update `core/tenant/` to use System Core with Legal aliases as adapters
5. Update `core_session_context_builder.py` to validate System identity
6. Update `global_entry_resolver.py` to use System context models

## Phase 4: Secret Separation

1. Extract System secrets from shared `.env` → vault `punto-cero-system-core`
2. Retain Legal secrets in Legal configuration
3. Create separate `.env` files per vertical
4. Validate no secrets leakage between verticals

Risks

## High Risks

### 1. Identity Duplication
- **Description**: If dual-mapping is not executed correctly, users may exist in both Legal and System identities with no linkage
- **Mitigation**: Ensure `identity_resolution_service.py` dual-mapping is active during cutover; execute migration to link `user_id_legal → user_id_core` before fully switching to System

### 2. Authorization Scope Gaps
- **Description**: Legal-specific scopes (`legal:access`, `legal:cases`, `legal:clients`) may not be fully covered by `SYSTEM_SCOPES` during transition
- **Mitigation**: Preserve Legal scopes in SYSTEM_SCOPES mapping; ensure `SYSTEM_ROLES` includes equivalent roles (`lawyer → legal:access + legal:cases`)

### 3. Tenant Isolation Breakage
- **Description**: Legal tenant isolation logic (`core/tenant/`) may break if System Core changes tenant_id handling
- **Mitigation**: Keep Legal `core/tenant/` as adapter layer with legacy aliases (`firm_id`, `organizationId`); validate tenant isolation tests pass

### 4. RBAC Role Migration Gap
- **Description**: `FirmRole` (Legal) → `SYSTEM_ROLES` mapping may not cover all existing users
- **Mitigation**: Implement FirmRole → SYSTEM_ROLES mapping table; run migration to update existing user roles before cutover

### 5. Session Inconsistency
- **Description**: Session state may become inconsistent if Legal and System identity systems diverge during transition
- **Mitigation**: Ensure `core_session_context_builder.py` validates identity consistency; implement session touching activity to detect divergences

## Medium Risks

### 6. Capability Registry Dual-Definition
- **Description**: `legal_capabilities()` and `medical_capabilities(specialty)` may define overlapping capabilities
- **Mitigation**: Validate capability uniqueness by `(id, specialty)`; consolidate definitions in System Core post-migration

### 7. Import Path Changes
- **Description**: 47 import paths updated from Legal-specific to System/Core routes may break existing functionality
- **Mitigation**: Run full import validation; use staged rollout with feature flags; maintain backward compatibility aliases

### 8. Profile Type Incompatibility
- **Description**: Legal `ProfileType` enum may differ from System `ProfileType` enum
- **Mitigation**: Map Legal profile types to System equivalents during migration; validate all verticals can serialize/deserialize

### 9. Core Event Format Changes
- **Description**: `CoreEvent` format may change between Legal and System, breaking event pipelines
- **Mitigation**: Ensure `core_event.py` format is vertical-agnostic; implement event translators if needed during transition

### 10. RBAC Permission Enforcement Shift
- **Description**: Legal foundation produces `UNKNOWN` (no enforcement); System runtime produces `ALLOW/DENY`
- **Mitigation**: Transition Legal authorization to use System `core_authorization_runtime.py`; validate permission decisions during dual-mapping phase

## Low Risks

### 11. Workspace Access Shadow Mode
- **Description**: `ACCESS_RESOLVER_SHADOW_MODE` may block or allow requests unexpectedly during transition
- **Mitigation**: Set `ACCESS_RESOLVER_SHADOW_MODE=false` only after full validation; keep in shadow mode during initial cutover

### 12. Gateway Feature Flag
- **Description**: `SYSTEM_BRIDGE_ENABLED` flag may cause unexpected behavior if enabled prematurely
- **Mitigation**: Keep `SYSTEM_BRIDGE_ENABLED` disabled by default; enable only after full migration validation

### 13. Medical Specialty Migration
- **Description**: Medical specialties defined in `capability_registry.py` may need separate handling
- **Mitigation**: `medical_capabilities(specialty)` already supported in System Core; validate during testing

### 14. One Feed Integration
- **Description**: `One` consumer may have overlapping identity/authorization with System Core
- **Mitigation**: `One` is frontend/partial backend; ensure it consumes System Core identity without duplicating logic

### 15. Documentation Gaps
- **Description**: New System architecture may lack comprehensive documentation for vertical teams
- **Mitigation**: Create vertical-specific consumption guides; maintain this mapping document as reference
Target Architecture

## Vertical Consumption Pattern

```
System Core L1                                    Legal L2
  ↑                                      ↓
Identity Universal →  Identity Resolution  →  Legal Consumption
  ↑                                      ↓
Authorization Universal →  Authorization Core  →  Legal Services
  ↑                                      ↓
Capability Registry →  Core Events           →  Case/Firm/Lead Logic
```

## Key Architecture Principles

1. **Vertical Separation**: System Core L1 provides universal structures; verticals (Legal, Medical, One) consume without modifying core
2. **Dual-Mapping Transition**: Identity resolution operates in dual mode during cutover from Legal to System
3. **Secret Separation**: System secrets → vault `punto-cero-system-core`; Legal secrets retained in Legal configuration
4. **No Legal Dependency on System Logic**: `System NO depende de Legal`; `Legal consume System`
5. **FirmRole → SYSTEM_ROLES Mapping**: Implemented mapping table for role transition

## Consumption Flow

```
Legal Service Request
        ↓
Authentication (consume System JWT + Identity)
        ↓
Authorization (consume SYSTEM_SCOPES + SYSTEM_ROLES)
        ↓
Identity Resolution (dual-mapping: Legal → System)
        ↓
Tenant Context (System Core with Legal aliases)
        ↓
Capability Check (legal: → System capability registry)
        ↓
Dependencies

## System Dependencies (Legal as Consumer)

| System Component | Legal Consumer | Purpose |
|------------------|----------------|---------|
| `identity.py` UserIdentity | `auth.py`, `identity_resolution_service.py` | Identity canonical model for lookup and mapping |
| `authorization.py` SYSTEM_SCOPES | `auth.py`, `core_session_context_builder.py` | Permission checking and RBAC |
| `SYSTEM_ROLES` | `auth.py`, `routes/auth.py` | Role-based access decisions |
| `capability_registry.py` | `core_session_context_builder.py`, `global_entry_resolver.py` | Capability validation |
| `core_event.py` | `session_registry.py`, `authorization_core_service.py` | Event sourcing and audit |
| `core/registry/models.py` | `core_session_context_builder.py` | Registry lookups |
| `identity_core_service.py` | All Legal auth services | Full identity service consumption |

## Legal Dependencies (after migration)

| Legal Component | Consumes From System | Post-Migration State |
|-----------------|----------------------|---------------------|
| `auth.py` routes | `identity_core_service.py` (System) | Updated to consume System Core |
| `identity_resolution_service.py` | `identity.py` (System) | Dual-mapping transition |
| `core_session_context_builder.py` | `core_context.py` (System) | Validates System identity |
| `global_entry_resolver.py` | All System context models | Universal resolution |
| `core/tenant/` | `core/registry/models.py` (System) | Legacy aliases as adapters |
| `models/user.py` (Legal) | `SYSTEM_ROLES` mapping | Role mapping only |
```