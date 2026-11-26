---
## F) Confirmación explícita

**LA MIGRACIÓN NO HA SIDO EJECUTADO**

**Estados confirmados:**
- ✅ Code changes: 0
- ✅ Files moved: 0
- ✅ Migration executed: 0
- ✅ Deploy: 0

**El documento es un PLAN de ejecución, no una ejecución real.**

**Próximo paso:** Aprobación por stakeholders y autorización para ejecutar FASE 1.

**SYSTEM LEGAL MIGRATION EXECUTION PLAN COMPLETE**
---
## E) Validaciones posteriores

### 1. Tests
- [ ] Ejecutar `pytest` en `punto-cero-legal` y verificar que todos pasan
- [ ] Ejecutar `pytest` en `punto-cero-system` y verificar que todos pasan
- [ ] Verificar que no hay tests rotados por la migración de paths

### 2. Imports
- [ ] Revisar que todos los imports en `punto-cero-system/` aprecian a módulos dentro del mismo repositorio
- [ ] Verificar que no queden imports a `punto-cero-legal` en el repos System
- [ ] Actualizar cualquier import restante a rutas relativas o paquetes instalados

### 3. Build
- [ ] Verificar que `pip install -e .` funciona en ambos repositorios
- [ ] Confirmar que no hay errores de módulo no encontrado
- [ ] Validar que la build de producción no rompe nada

### 4. Separación arquitectónica
- [ ] Revisar diagrama de dependencias: System ←→ Legal debe ser unidireccional (Legal ← System) o nula
- [ ] Verificar que System Core no tenga dependencias a verticales específicas
- [ ] Confirmar que Legal puede operar sin importar absolutamente nada de System

### 5. Ausencia de lógica Legal dentro de System
- [ ] Buscar en `punto-cero-system/` por referencias a "legal:", "case:", "firm:" specialties
- [ ] Verificar que `capability_registry.py` no tiene `legal_capabilities()` o `medical_capabilities()` (o que están correctamente acotados)
- [ ] Revisar que `rbac.py` solo tiene FirmRole y SYSTEM_ROLES, sin legal:permissions
- [ ] Validar que `core_event.py` no incluye metadatos específicos de Legal
---
## D) Plan de reversión

### Cómo volver atrás si aparece una dependencia inesperada

**Escenario:** Después de migrar FASE 1, se descubre que algún módulo System depende aún de lógica Legal no migrada.

**Pasos de reversión:**

1. **Identificar dependencia:** Usar `grep` o búsqueda de imports en código migrado
   ```
   grep -r "from backend" --include="*.py" punto-cero-system/
   ```

2. **Mover archivo de regreso:** Movernos el archivo del repos System al repos Legal
   ```
   mover punto-cero-system/core/registry/__init__.py vuelta a punto-cero-legal/backend/core/registry/
   ```

3. **Restaurar .env:** Asegurar que las 14 vars Legal y 5 vars System estén en sus lugares correctos
   - Legal vars → `.env` de punto-cero-legal
   - System vars → vault de punto-cero-system-core

4. **Restaurar imports:** Actualizar todos los import paths en código que quedó en Legal

5. **Validar reversión:** Ejecutar tests en ambos repositorios
   ```
   cd punto-cero-legal && python -m pytest tests/
   cd punto-cero-system && python -m pytest tests/
   ```

6. **Documentar lección:** Anotar qué dependencia inesperada apareció y cómo prevenirla en futuras migraciones

**Rollback automático (si usa git):**
```
git restore --source=punto-cero-legal -- punto-cero-system/
git checkout main -- punto-cero-legal/
---
## C) Orden seguro de migración

### FASE 1: Contratos y tipos base (2-3 semanas)
Objetivo: Migrar la fundación Core L1 agnóstica a verticales.

- [ ] Mover `backend/core/registry/__init__.py` → `punto-cero-system/core/registry/`
- [ ] Mover `backend/core/registry/models.py` → `punto-cero-system/core/registry/`
- [ ] Mover `backend/core/registry/core_context_resolution_foundation.py` → `punto-cero-system/core/registry/` **(después de FASE 1.1)**
- [ ] Mover `backend/models/identity.py` → `punto-cero-system/core/identity/`
- [ ] Mover `backend/models/user.py` → `punto-cero-system/core/user/`
- [ ] Mover `backend/models/authorization.py` → `punto-cero-system/core/authorization/`
- [ ] **VALIDAR:** Que no queden imports a Legal en los módulos migrados
- [ ] **VALIDAR:** Que los 5 vars System (.env) hayan sido extraídas a vault
- [ ] **VALIDAR:** Code changes: 0, Files moved: 11 + 2 docs

### FASE 2: Identity / Authorization / Capability / Context (3-4 semanas)
Objetivo: Migrar componentes System Layer completos.

- [ ] Mover `backend/models/capability_registry.py` → `punto-cero-system/core/capability-registry/`
- [ ] **DECISIÓN:** Definir boundaries de medical specialties (¿se quedan en Legal o van a Core L1?)
- [ ] Mover `backend/models/core_event.py` → `punto-cero-system/core/core-event/`
- [ ] Mover `backend/models/rbac.py` → `punto-cero-system/core/rbac/` **CON mapping de roles previo**
- [ ] Mover `system/README.md` → `punto-cero-system/docs/`
- [ ] Mover `system/LICENSE` → `punto-cero-system/`
- [ ] **VALIDAR:** Mapping de FirmRole → SYSTEM_ROLES completado
- [ ] **VALIDAR:** Que no haya imports circulares entre módulos migrados
- [ ] **VALIDAR:** Architecture changes planificadas pero no ejecutadas
- [ ] **VALIDAR:** Code changes: 0 (solo paths de import actualizados)

### FASE 3: Servicios System Layer (2-3 semanas)
Objetivo: Migrar servicios que consumen los modelos migrados.

- [ ] Revisar todos los servicios en `backend/services/` y `frontend/src/`
- [ ] Actualizar import paths de modelos migrados
- [ ] Verificar que no queden dependencias ocultas a Legal
- [ ] Ejecutar tests en entorno aislado
- [ ] **VALIDAR:** Tests passing en cada repositorio aislado
- [ ] **VALIDAR:** Ausencia de lógica Legal dentro de System

### FASE 4: Validación de Legal como consumidor L2 (2 semanas)
Objetivo: Confirmar que Legal funciona independiente y consume System como L2.

- [ ] Revisar que `backend/services/legal_os_services` no importan de System
- [ ] Revisar que `frontend/src/verticals/legal/config.js` no consume vars de System
- [ ] Validar `.env` Legal no tiene vars System expuestas
- [ ] Firmar-off con stakeholders de Legal y System
- [ ] **CONFIRMAR explícitamente:** La migración NO ha sido ejecutada
- [ ] **CONFIRMAR explícitamente:** Métricas finales:
  - Code changes: 0
  - Files moved: 0
  - Migration executed: 0
  - Deploy: 0
- [ ] **MARKER FINAL:** SYSTEM LEGAL MIGRATION EXECUTION PLAN COMPLETE
---
## B) Dependencias antes de mover

### Imports actuales que requieren atención

**1. En `capability_registry.py`:**
- `from authorization_foundation import KNOWN_ACTIONS, KNOWN_DOMAINS, CapabilityDescriptor, PermissionDescriptor`
- `authorization_foundation.py` pertenece a: System Layer (define actions/domains base) o Legal (define legal-specific actions)?
- **Decisión pending:** Revisar sección REVIEW_REQUIRED del inventory

**2. En `identity_resolution_service.py`:**
- Lógica: email → user_id_core, legacy_objectid → user_id_core
- Fuentes de confianza: user_id_core (futuro), legacy_objectid (actual), email (productivo)
- **Decisión pending:** Permanecer en Legal o migrar a System Core?

### Variables de entorno System (5 variables a extraer)

Desde `.env` clasificación System:
1. `GOOGLE_CLIENT_ID` - OAuth Google authentication
2. `GOOGLE_CLIENT_SECRET` - OAuth Google authentication
3. `TOKEN_ENCRYPTION_KEY` - Encriptación de tokens del sistema
4. `ACCESS_RESOLVER_SHADOW_MODE` - Modo sombra del resolver de acceso
5. `ENVIRONMENT` - Entorno (development/production/staging)

**Acción:** Extraer a vault de `punto-cero-system-core` antes de la Fase 1

### Secretos a separar (22 total)

| Categoría | Cantidad | Variables ejemplo |
|-----------|----------|-------------------|
| **Legal** | 14 | MONGO_URL, DB_NAME, SECRET_KEY, JWT_SECRET, GEMINI_API_KEY, META_APP_ID, META_APP_SECRET, META_PHONE_NUMBER_ID, META_ACCESS_TOKEN, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MP_ACCESS_TOKEN |
| **System** | 5 | GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, TOKEN_ENCRYPTION_KEY, ACCESS_RESOLVER_SHADOW_MODE, ENVIRONMENT |
| **Sin clasificar** | 3 | ENVIRONMENT (definición general), COMMERCE_PAYMENT_HARDENING, FASE references |

**Acción:** 5 System vars migrarse a punto-cero-system-core vault; 14 Legal permanecer en punto-cero-legal

### Referencias cruzadas con Legal (requieren validación)

1. **`rbac.py` → firm models:** Define FirmRole permissions (FIRM_OWNER, PARTNER, SENIOR_LAWYER, LAWYER, etc.) - requerir mapping a SYSTEM_ROLES
2. **`capability_registry.py` → legal: / medical: specialties:** Contiene ambas prefijos; definir boundaries de separación
3. **`identity.py` / `user.py` → Legal services:** UserIdentity y ProfileType - verificar que no contengan lógica vertical
4. **`legal_os_engines.py` → nombres de colecciones Mongo:** (leads, cases, users, organizations, commissions) - requerir decoupling total
5. **`config.js` (frontend) → darwinContext: "legal":** - verificar reutilización para Medical/One
# SYSTEM-LEGAL-MIGRATION-EXECUTION-PLAN.md

**Repositorio objetivo:** `C:\Users\darwi\punto-cero-system`
**Repositorio origen:** `C:\Users\darwi\Documents\punto-cero-legal`

**FASE ACTUAL:** Plan de ejecución previa - No se ejecutará ninguna migración
**Estado:** Code changes: 0 | Files moved: 0 | Migration executed: 0 | Deploy: 0

---
## A) Lista exacta de archivos que serán migrados

### SYSTEM_LAYER_MIGRATE (11 archivos + 2 documentación)

| # | Archivo | Ruta actual | Ruta destino | Clasificación |
|---|---------|-------------|--------------|---------------|
| 1 | `backend/core/registry/__init__.py` | `C:\Users\darwi\Documents\punto-cero-legal\backend\core\registry\` | `C:\Users\darwi\punto-cero-system\core\registry\` | SYSTEM_LAYER_MIGRATE |
| 2 | `backend/core/registry/core_context_resolution_foundation.py` | `C:\Users\darwi\Documents\punto-cero-legal\backend\core\registry\` | `C:\Users\darwi\punto-cero-system\core\registry\` | SYSTEM_LAYER_MIGRATE |
| 3 | `backend/core/registry/models.py` | `C:\Users\darwi\Documents\punto-cero-legal\backend\core\registry\` | `C:\Users\darwi\punto-cero-system\core\registry\` | SYSTEM_LAYER_MIGRATE |
| 4 | `backend/models/authorization.py` | `C:\Users\darwi\Documents\punto-cero-legal\backend\models\` | `C:\Users\darwi\punto-cero-system\core\authorization\` | SYSTEM_LAYER_MIGRATE |
| 5 | `backend/models/capability_registry.py` | `C:\Users\darwi\Documents\punto-cero-legal\backend\models\` | `C:\Users\darwi\punto-cero-system\core\capability-registry\` | SYSTEM_LAYER_MIGRATE |
| 6 | `backend/models/core_event.py` | `C:\Users\darwi\Documents\punto-cero-legal\backend\models\` | `C:\Users\darwi\punto-cero-system\core\core-event\` | SYSTEM_LAYER_MIGRATE |
| 7 | `backend/models/rbac.py` | `C:\Users\darwi\Documents\punto-cero-legal\backend\models\` | `C:\Users\darwi\punto-cero-system\core\rbac\` | SYSTEM_LAYER_MIGRATE |
| 8 | `backend/models/identity.py` | `C:\Users\darwi\Documents\punto-cero-legal\backend\models\` | `C:\Users\darwi\punto-cero-system\core\identity\` | SYSTEM_LAYER_MIGRATE |
| 9 | `backend/models/user.py` | `C:\Users\darwi\Documents\punto-cero-legal\backend\models\` | `C:\Users\darwi\punto-cero-system\core\user\` | SYSTEM_LAYER_MIGRATE |
| 10 | `system/README.md` | `C:\Users\darwi\Documents\punto-cero-legal\system\` | `C:\Users\darwi\punto-cero-system\docs\` | SYSTEM_LAYER_MIGRATE |
| 11 | `system/LICENSE` | `C:\Users\darwi\Documents\punto-cero-legal\system\` | `C:\Users\darwi\punto-cero-system\` | SYSTEM_LAYER_MIGRATE |

### CORE_L1_MIGRATE (5 componentes integrados)

| Componente | Funcionalidad | Extracción futura a `punto-cero-system-core` |
|------------|--------------|---------------------------------------------|
| `capability_registry.py` | Capability system con specialties legal: y medical: | Extraer después de definir boundaries de specialties |
| `authorization.py` | Base authorization con SYSTEM_SCOPES, SYSTEM_ROLES | Extraer como layer agnóstico a vertical |
| `core_event.py` | Core eventos FASE E3: event_id, event_type, metadata, correlation_id | Extraer como evento universal |
| `identity.py` | UserIdentity canonical: user_id_core, status, legacy_ids, IdentityMapping | Extraer como identidad independiente |
| `user.py` | User model con ProfileType, Presentation, FASE 6.1 Identity Contract | Extraer como contrato de presentación |