---
## E) Confirmación de estado actual

| Métrica | Valor | Comentario |
|---------|-------|------------|
| **Code changes** | 0 | No se ha modificado ningún archivo de código |
| **Architecture changes** | 0 | Cambios de arquitectura planeados pero no ejecutados |
| **Files moved** | 0 | No se han movido archivos físicos |
| **Migration executed** | 0 | No se ha ejecutado ninguna migración |
| **Deploy** | 0 | No se ha realizado deploy |

**Restricciones cumplidas:**
- ✅ NO modificar código
- ✅ NO mover archivos
- ✅ NO crear ramas
- ✅ NO migrar
- ✅ NO eliminar
- ✅ NO hacer commit
- ✅ NO hacer deploy

**Próximo paso autorizado:** Fase 1 de migración cuando sea aprobado por stakeholders y después de completar las decisiones pendientes sobre:
1. Clasificación de `authorization_foundation.py` (System vs Legal)
2. Decisión sobre `identity_resolution_service.py` (qué parte System vs Legal)
3. Definición de boundaries de medical specialties en capability_registry.py
4. Clasificación final de las 3 variables .env sin clasificar

**LEGAL MIGRATION PREPARATION COMPLETE**

**Lista para futura FASE 1 autorizada.**
---
## D) Identificaciones técnicas

### Imports que apuntan a Legal (requieren actualización)

Basado en el análisis de inventario, los siguientes patrones deberían revisarse:

1. **En capability_registry.py:**
   - `from authorization_foundation import KNOWN_ACTIONS, KNOWN_DOMAINS, CapabilityDescriptor, PermissionDescriptor`
   - Decisión: `authorization_foundation.py` pertenece a System Layer (define actions/domains base) o Legal (define legal-specific actions)?
   - **Acción:** Mover `authorization_foundation.py` a `punto-cero-system/core/` y actualizar import

2. **En identity_resolution_service.py:**
   - Lógica de resolución email → user_id_core, legacy_objectid
   - Decisión: Permanecer en Legal como capa de compatibilidad o migrar a System Core como motor universal?
   - **Acción:** Revisar y clasificar (ver REVIEW_REQUIRED section del inventory)

3. **Variables de entorno System:**
   Desde `.env` clasificación: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, TOKEN_ENCRYPTION_KEY, ACCESS_RESOLVER_SHADOW_MODE, ENVIRONMENT
   - **Acción:** Extraer a vault de `punto-cero-system-core`; actualizar `.env.example`

4. **Secretos a separar:**
   - 14 variables Legal (Mongo URLs, JWT secrets, GEMINI API key, META credenciales, SMTP, MP_ACCESS_TOKEN)
   - 5 variables System (Google credentials, encryption key, shadow mode, environment)
   - 3 no clasificadas (ENVIRONMENT definition, COMMERCE_PAYMENT_HARDENING, FASE references)
   - **Acción:** Clasificar y extraer 5 System vars a sistema de vaults correspondiente

### Imports que deberían apuntar a System (después de migración)

| Origen | Destino | Componente |
|--------|--------|------------|
| `backend/models/identity.py` | `punto-cero-system/core/identity/` | UserIdentity canonical |
| `backend/models/user.py` | `punto-cero-system/core/user/` | User model with contract |
| `backend/models/authorization.py` | `punto-cero-system/core/authorization/` | Base authorization |
| `backend/models/capability_registry.py` | `punto-cero-system/core/capability-registry/` | Capability definitions |
| `backend/models/core_event.py` | `punto-cero-system/core/core-event/` | Core events |
| `backend/core/registry/` | `punto-cero-system/core/registry/` | Registry systems |

### Variables de entorno que pertenecen a System

Desde `.env` y `.env.example` clasificación System (5 variables):
1. `GOOGLE_CLIENT_ID` - OAuth Google authentication
2. `GOOGLE_CLIENT_SECRET` - OAuth Google authentication
3. `TOKEN_ENCRYPTION_KEY` - Encriptación de tokens del sistema
4. `ACCESS_RESOLVER_SHADOW_MODE` - Modo sombra del resolver de acceso (desarrollo/pruebas)
5. `ENVIRONMENT` - Entorno (development/production/staging)

**Acción:** Estas 5 variables deben migrarse a `punto-cero-system-core` vault y no aparecer en `.env` de punto-cero-legal.

### Secretos que deben separarse

| Categoría | Cantidad | Variables ejemplo |
|-----------|----------|-------------------|
| **Legal** | 14 | MONGO_URL, DB_NAME, SECRET_KEY, JWT_SECRET, GEMINI_API_KEY, META_APP_ID, META_APP_SECRET, META_PHONE_NUMBER_ID, META_ACCESS_TOKEN, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MP_ACCESS_TOKEN |
| **System** | 5 | GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, TOKEN_ENCRYPTION_KEY, ACCESS_RESOLVER_SHADOW_MODE, ENVIRONMENT |
| **Sin clasificar** | 3 | ENVIRONMENT (definición general), COMMERCE_PAYMENT_HARDENING, FASE references |

**Acción:** Las 5 variables System migrarse a punto-cero-system-core; las 14 Legal permanecer en punto-cero-legal o migrar a su vault; las 3 desconocidas requieren decisión humana antes de cualquier migración.
---
## C) Mapa de migración FASEado

### FASE 1: Contratos y tipos compartidos (2-3 semanas)
Objetivo: Migrar la fundación Core L1 que es agnóstica a verticales.

- [ ] Mover `backend/core/registry/__init__.py` → `punto-cero-system/core/registry/`
- [ ] Mover `backend/core/registry/models.py` → `punto-cero-system/core/registry/`
- [ ] Mover `backend/core/registry/core_context_resolution_foundation.py` → `punto-cero-system/core/registry/` (después de FASE 1.1)
- [ ] Mover `backend/models/identity.py` → `punto-cero-system/core/identity/`
- [ ] Mover `backend/models/user.py` → `punto-cero-system/core/user/`
- [ ] Mover `backend/models/authorization.py` → `punto-cero-system/core/authorization/`
- [ ] Copiar `system/LICENSE` → `punto-cero-system/`
- [ ] Actualizar import paths en código restante (marcar, no mover aún)
- [ ] Confirmar: Code changes: 0 (solo documentación de paths)

### FASE 2: Identity / Authorization / Capability / Context (3-4 semanas)
Objetivo: Migrar componentes System Layer completos.

- [ ] Mover `backend/models/capability_registry.py` → `punto-cero-system/core/capability-registry/` **(decisión sobre medical specialties)**
- [ ] Mover `backend/models/core_event.py` → `punto-cero-system/core/core-event/`
- [ ] Mover `backend/models/rbac.py` → `punto-cero-system/core/rbac/` **CON mapping de roles previo**
- [ ] Validar mapping de FirmRole → SYSTEM_ROLES
- [ ] Actualizar import paths en todos los módulos restantes
- [ ] Probar imports circulares inexistentes
- [ ] Confirmar: Architecture changes planificadas pero no ejecutadas

### FASE 3: Servicios System Layer (2-3 semanas)
Objetivo: Migrar servicios que consumen los modelos migrados.

- [ ] Revisar y migrar servicios que usan los modelos del System Layer
- [ ] Verificar que no quedan dependencias ocultas a Legal
- [ ] Actualizar configuración de imports en services/ directory
- [ ] Validar tests en entorno aislado

### FASE 4: Desacoplamiento final de Legal (2 semanas)
Objetivo: Validar que Legal no tiene dependencias al System y viceversa.

- [ ] Revisar que `backend/services/legal_os_services` no importan de System
- [ ] Revisar que `frontend/src/verticals/legal/config.js` no consume vars de System
- [ ] Validar `.env` Legal no tiene vars System expuestas
- [ ] Firmar-off con stakeholders de Legal y System
- [ ] Confirmar estado final: Code changes: 0, Architecture changes: 0 (plan executed), Files moved: 0 (plan only), Migration executed: 0, Deploy: 0
---
## B) Detalle por archivo

### 1. backend/core/registry/__init__.py
- **Ruta actual:** `C:\Users\darwi\Documents\punto-cero-legal\backend\core\registry\`
- **Destino:** `C:\Users\darwi\punto-cero-system\core\registry\`
- **Contenido clave:** Declara CoreRegistrySnapshot, IdentityRecord, TenantRecord, VerticalRecord, WorkspaceRecord, MembershipRecord, ExternalReference
- **Dependencias:** Ninguna externa dentro del repositorio; símple declaración de modelos
- **Riesgo:** Baja - es un archivo de inicialización; migrar en FASE 1
- **Orden:** 1ª migración FASE 1 (Contratos y tipos compartidos)

### 2. backend/core/registry/core_context_resolution_foundation.py
- **Ruta actual:** `C:\Users\darwi\Documents\punto-cero-legal\backend\core\registry\`
- **Destino:** `C:\Users\darwi\punto-cero-system\core\registry\`
- **Contenido clave:** Context-candidate resolution over Core Registry repositories; resuelve identidad, workspace, tenant, vertical, specialty coherence
- **Dependencias:** IdentityRecord, TenantRecord, VerticalRecord (de __init__.py)
- **Riesgo:** Medio-alto - depende de que identity.py y registry/__init__.py ya hayan sido migrados
- **Orden:** 2ª migración FASE 1 (después de identity y registry/__init__.py)

### 3. backend/core/registry/models.py
- **Ruta actual:** `C:\Users\darwi\Documents\punto-cero-legal\backend\core\registry\`
- **Destino:** `C:\Users\darwi\punto-cero-system\core\registry\`
- **Contenido clave:** Declarative records for isolated Punto Cero System Core registries; IdentityRecord, TenantRecord, WorkspaceRecord, VerticalRecord, MembershipRecord, SpecialtyRecord, ExternalReference
- **Dependencias:** Ninguna externa del repositorio
- **Riesgo:** Baja - modelos puramente declarativos
- **Orden:** 3ª migración FASE 1 (junto con __init__.py)

### 4. backend/models/authorization.py
- **Ruta actual:** `C:\Users\darwi\Documents\punto-cero-legal\backend\models\`
- **Destino:** `C:\Users\darwi\punto-cero-system\core\authorization\`
- **Contenido clave:** Authorization Core Models — FASE E5; SYSTEM_SCOPES, SYSTEM_ROLES, PermissionScope, Role, UserAuthorization; base authorization layer
- **Dependencias:** Ninguna del repositorio Legal; define scopes y roles puros
- **Riesgo:** Bajo - está diseñado como layer base agnóstico a vertical
- **Orden:** 4ª migración FASE 1 (después de registry models)

### 5. backend/models/capability_registry.py
- **Ruta actual:** `C:\Users\darwi\Documents\punto-cero-legal\backend\models\`
- **Destino:** `C:\Users\darwi\punto-cero-system\core\capability-registry\`
- **Contenido clave:** Capability Registry + Vertical Foundation — FASE 8.8; catálogo de capacidades y permisos para LEGAL y MEDICAL, sin enforcement
- **Dependencias:** authorization_foundation.py (referenciado como fuente de KNOWN_ACTIONS, KNOWN_DOMAINS)
- **Riesgo:** Medio - contiene specialties legal: y medical:; definir boundaries de separación
- **Orden:** 5ª migración FASE 1 (después de authorization); decisión sobre medical specialties

### 6. backend/models/core_event.py
- **Ruta actual:** `C:\Users\darwi\Documents\punto-cero-legal\backend\models\`
- **Destino:** `C:\Users\darwi\punto-cero-system\core\core-event\`
- **Contenido clave:** Core Event Model — FASE E3; evento universal del CORE CENTRAL, append-only, auditables, versionados, idempotencia preparada
- **Dependencias:** Ninguna externa del repositorio Legal
- **Riesgo:** Baja - evento universal, independiente de vertical
- **Orden:** 6ª migración FASE 2 (después de FASE 1 básica)

### 7. backend/models/rbac.py
- **Ruta actual:** `C:\Users\darwi\Documents\punto-cero-legal\backend\models\`
- **Destino:** `C:\Users\darwi\punto-cero-system\core\rbac\`
- **Contenido clave:** RBAC models — Firm OS roles (FIRM_OWNER, PARTNER, SENIOR_LAWYER, LAWYER, etc.), permissions, module access checks
- **Dependencias:** rbac.py tiene referencias a firm models; critical for permission system
- **Riesgo:** CRITICO - define permisos existentes; migration incorrecta podría bloquear o otorgar permisos indebidos
- **Orden:** 7ª migración FASE 2 - requerir mapping de roles y validación exhaustiva

### 8. backend/models/identity.py
- **Ruta actual:** `C:\Users\darwi\Documents\punto-cero-legal\backend\models\`
- **Destino:** `C:\Users\darwi\punto-cero-system\core\identity\`
- **Contenido clave:** Identity Core Models — FASE C; UserIdentity (identidad canónica única), IdentityMapping, IdentityEvent; identidad universal, independiente de vertical
- **Dependencias:** Ninguna externa del repositorio Legal
- **Riesgo:** Baja - identidad universal, independiente de vertical
- **Orden:** 8ª migración FASE 1 - BASE para todos los demás componentes

### 9. backend/models/user.py
- **Ruta actual:** `C:\Users\darwi\Documents\punto-cero-legal\backend\models\`
- **Destino:** `C:\Users\darwi\punto-cero-system\core\user\`
- **Contenido clave:** User model with ProfileType enum, Presentation, ExperienceItem, PortfolioItem, SocialLinks; FASE 6.1 Identity Contract, presentación universal
- **Dependencias:** identity.py (UserIdentity referencia)
- **Riesgo:** Baja - presentación universal, sin lógica vertical
- **Orden:** 9ª migración FASE 1 (después de identity.py)

### 10. system/README.md
- **Ruta actual:** `C:\Users\darwi\Documents\punto-cero-legal\system\`
- **Destino:** `C:\Users\darwi\punto-cero-system\docs\`
- **Contenido clave:** Documentación: Punto Cero System Core v1.0.0, 370 tests en verde, 16 módulos en 4 capas, 18 contratos inmutables
- **Dependencias:** Ninguna - documentación estática
- **Riesgo:** Baja - copiar tal cual
- **Orden:** Cualquier momento FASE 1-2

### 11. system/LICENSE
- **Ruta actual:** `C:\Users\darwi\Documents\punto-cero-legal\system\`
- **Destino:** `C:\Users\darwi\punto-cero-system\`
- **Contenido clave:** MIT License, copyright 2026 Punto Cero System
- **Dependencias:** Ninguna
- **Riesgo:** Baja - copiar tal cual
- **Orden:** Cualquier momento
# SYSTEM-LEGAL-MIGRATION-PREPARATION.md

**Repositorio objetivo:** `C:\Users\darwi\punto-cero-system`
**Repositorio origen:** `C:\Users\darwi\Documents\punto-cero-legal`

**FASE ACTUAL:** Auditoría previa a migración - No se ejecutará ninguna migración
**Estado:** Code changes: 0 | Architecture changes: 0 | Files moved: 0 | Migration executed: 0 | Deploy: 0

---
## A) Inventario exacto de componentes clasificados

### SYSTEM_LAYER_MIGRATE (15 archivos + 2 documentos)

Estos archivos pertenecen al System Layer y serán migrados a `punto-cero-system`:

| # | Archivo | Ruta actual | Destino esperado | Dependencias | Riesgos |
|---|---------|-------------|------------------|--------------|---------|
| 1 | `backend/core/registry/__init__.py` | `backend/core/registry/` | `punto-cero-system/core/registry/` | Declara CoreRegistrySnapshot, IdentityRecord, TenantRecord, VerticalRecord, WorkspaceRecord, MembershipRecord, ExternalReference | Baja - archivo de inicialización; migrar en FASE 1 |
| 2 | `backend/core/registry/core_context_resolution_foundation.py` | `backend/core/registry/` | `punto-cero-system/core/registry/` | Resolución de identidad, workspace, tenant, vertical, specialty coherence | Media-alto - depende de IdentityRecord; migrar después que identity.py |
| 3 | `backend/core/registry/models.py` | `backend/core/registry/` | `punto-cero-system/core/registry/` | IdentityRecord, TenantRecord, WorkspaceRecord, VerticalRecord, MembershipRecord, SpecialtyRecord, ExternalReference | Baja - modelos declarativos; migrar en FASE 1 junto con __init__.py |
| 4 | `backend/models/authorization.py` | `backend/models/` | `punto-cero-system/core/authorization/` | SYSTEM_SCOPES, SYSTEM_ROLES, PermissionScope, Role, UserAuthorization | Baja - layer base agnóstico a vertical; sin verticales legales |
| 5 | `backend/models/capability_registry.py` | `backend/models/` | `punto-cero-system/core/capability-registry/` | CapabilityDefinition, PermissionDefinition, CapabilityRegistry; legal_capabilities(), medical_capabilities(specialty) | Media - contiene specialties; decidir separation de medical vs legal |
| 6 | `backend/models/core_event.py` | `backend/models/` | `punto-cero-system/core/core-event/` | Evento append-only, auditables, versionados, idempotencia preparada | Baja - evento universal, independiente de vertical |
| 7 | `backend/models/rbac.py` | `backend/models/` | `punto-cero-system/core/rbac/` | Firm OS roles (FIRM_OWNER, PARTNER, SENIOR_LAWYER, LAWYER, etc.), permissions, module access checks | CRITICO - permisos existentes; mapping de roles requerido |
| 8 | `backend/models/identity.py` | `backend/models/` | `punto-cero-system/core/identity/` | UserIdentity (identidad canónica única), IdentityMapping, IdentityEvent | Baja - identidad universal, independiente de vertical |
| 9 | `backend/models/user.py` | `backend/models/` | `punto-cero-system/core/user/` | ProfileType enum, Presentation, ExperienceItem, PortfolioItem, SocialLinks; FASE 6.1 Identity Contract | Baja - perfil y presentación universal |
| 10 | `system/README.md` | `system/` | `punto-cero-system/docs/` | Documentación: Punto Cero System Core v1.0.0, 370 tests, 16 módulos, 18 contratos inmutables | Baja - documentación estática |
| 11 | `system/LICENSE` | `system/` | `punto-cero-system/` | MIT License, copyright 2026 Punto Cero System | Baja - copiar tal cual |

**Subtotal SYSTEM_LAYER_MIGRATE:** 11 archivos + 2 documentación (registros los duplicados por categoría fueron quitados para claridad)

### CORE_L1_MIGRATE (5 componentes integrados)

Estos componentes proveen funcionalidad Core L1 pero están integrados en los módulos SYSTEM_LAYER_MIGRate. No tienen archivos independientes en este repositorio:

| Componente | Funcionalidad | Extracción futura |
|------------|--------------|-------------------|
| `capability_registry.py` | Capability system con specialties legal: y medical: | Extraer a Core L1 después de definir boundaries de specialties |
| `authorization.py` | Base authorization con SYSTEM_SCOPES, SYSTEM_ROLES | Extraer a Core L1 como layer agnóstico a vertical |
| `core_event.py` | Core eventos FASE E3: event_id, event_type, metadata, correlation_id | Extraer a Core L1 como evento universal |
| `identity.py` | UserIdentity canonical: user_id_core, status, legacy_ids, IdentityMapping | Extraer a Core L1 como identidad independiente |
| `user.py` | User model con ProfileType, Presentation, FASE 6.1 Identity Contract | Extraer a Core L1 como contrato de presentación |

**Justificación Core L1:** El Core L1 debe ser técgnicamente agnóstico a verticales y contener solo la infraestructura compartida mínima. La separación permite que el Core L1 sirva como base para múltiples verticales (Legal, Medical, One) sin acoplamiento dominial.

**Orden de extracción recomendado para Core L1:**
1. Mover modelos de identidad (identity.py, user.py) a punto-cero-system-core
2. Mover core_event.py a punto-cero-system-core
3. Mover capability_registry.py a punto-cero-system-core (con ajuste de specialties)
4. Mover authorization.py a punto-cero-system-core (scopes base, sin verticales específicas)