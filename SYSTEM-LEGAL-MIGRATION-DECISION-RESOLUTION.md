---
## 6. DECISIÓN FINAL

### MIGRATION DECISION STATUS

#### Qué puede migrarse directamente:

1. **SYSTEM_LAYER_MIGRATE archivos** (11 + 2 docs)
   - Registry, models, context foundation, identity, user, authorization
   - Authorization con SYSTEM_SCOPES/SYSTEM_ROLES definidos
   - LICENSE y README docs (sin código)
   
2. **CORE_L1_MIGRATE 4 de 5 componentes**
   - `authorization.py` con SYSTEM_SCOPES/SYSTEM_ROLES
   - `core_event.py` con event_id, event_type, metadata, correlation_id
   - `identity.py` con UserIdentity canonical
   - `user.py` con ProfileType, Presentation, FASE 6.1
   
3. **Secretos System** (5 variables)
   - GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, TOKEN_ENCRYPTION_KEY, ACCESS_RESOLVER_SHADOW_MODE, ENVIRONMENT
   - Listos para extraer a vault punto-cero-system-core

4. **FirmRole → SYSTEM_ROLES mapping**
   - Tabla de transformación definida conceptualmente
   - Listo para implementar antes FASE 1

#### Qué necesita separación previa:

1. **capability_registry.py specialties** (legal: vs medical:)
   - Requerir definir boundaries antes de migrar
   - Sin migrar hasta decidir separación de verticales

2. **authorization_foundation.py división**
   - Requerir dividir en system vs vertical foundations
   - `capability_registry.py` solo importará lo necesario por vertical

3. **identity_resolution_service.py destino**
   - Migrar a punto-cero-system-core con mapping dual para Legal
   - Requerir creación mapping_service.py en Legal para compatibilidad

4. **3 variables .env UNKNOWN**
   - Definir ENVIRONMENT general, COMMERCE_PAYMENT_HARDENING, FASE references
   - Decidir clasificación antes ejecución

#### Qué necesita decisión humana:

1. **Medical specialties boundaries**
   - ¿Se separan legal: vs medical: en capability_registry.py?
   - Dueño: Arquitectura + Product

2. **authorization_foundation.py clasificación**
   - ¿Pertenece a System Layer o requiere división vertical?
   - Dueño: Equipo de Arquitectura

3. **identity_resolution_service.py fully migration**
   - ¿Migrar completamente a System Core o mantener dualidad?
   - Dueño: Equipo de Identidad

4. **3 variables .env clasificación**
   - ENVIRONMENT definition, COMMERCE_PAYMENT_HARDENING, FASE references
   - Dueño: Seguridad/DevOps

#### Qué queda bloqueado:

1. **Cualquier migración real de FASE 1**
   - Hasta resolver 5 dependencias bloqueantes y 3 decisiones pendientes
   - Mantener Code changes: 0, Files moved: 0

2. **Migrar legal: / medical: specialties sin boundaries**
   - Bloquea capability_registry.py migration
   - Requerir definición previa

3. **Usar authorization_foundation.py sin clasificar**
   - capability_registry.py dependerá de clasificación
   - Requerir división o System version

4. **Migrar identity_resolution_service.py sin mapping dual**
   - Riesgo de broken Legal services
   - Requerir mapping_service.py antes


==================================================
MÉTRICAS OBLIGATORIAS

Confirmar:

Code changes: 0
Files moved: 0
Migration executed: 0
Deploy: 0

FINAL MARKER:

SYSTEM LEGAL MIGRATION DECISION RESOLUTION COMPLETE

Esperar autorización antes de cualquier migración real.
---
## 5. FIRMROLE → SYSTEM_ROLES

### Crear mapa de transformación

#### Actual (Legal):
FirmRole (desde `rbac.py` y modelos Legal):
- FIRM_OWNER
- FIRM_PARTNER
- FIRM_SENIOR_LAWYER
- FIRM_LAWYER
- FIRM_ASSOCIATE
- FIRM_STAFF

#### Nuevo (Universal - System):
SYSTEM_ROLES (definidos en `authorization.py`):
- OWNER
- ADMIN
- MANAGER
- USER
- VIEWER

#### Mapa de transformación:

| FirmRole (Legal) | SYSTEM_ROLES (Universal) | Observación |
|------------------|------------------------|-------------|
| FIRM_OWNER | OWNER | Propietario → Propietario |
| FIRM_PARTNER | ADMIN | Partner → Admin (alta gestión) |
| FIRM_SENIOR_LAWYER | MANAGER | Senior Lawyer → Manager (gestión de equipo) |
| FIRM_LAWYER | USER | Lawyer → User (operación diaria) |
| FIRM_ASSOCIATE | USER | Associate → User (con restricciones) |
| FIRM_STAFF | VIEWER | Staff → Viewer (solo lectura) |

#### Cómo Legal consumirá roles universales:

1. **Mapping table en `rbac.py`:** Crear diccionario o tabla de transformación FirmRole → SYSTEM_ROLES
2. **Conversión en login/auth:** Al autenticar usuario Legal, convertir FirmRole a SYSTEM_ROLE
3. **Validación de permisos:** Usar SYSTEM_ROLES para checks de acceso, mapear desde FirmRole
4. **Transición gradual:** Durante migración, soportar ambos sistemas simultáneamente
5. **Documentación:** Documentar mapping table para equipos y stakeholders

#### Ventajas de esta transformación:
- Roles universales consistentes en todo el ecosistema
- Facilita extracción de verticales medical/business
- Reducir duplicación de definición de roles
- Mejor auditoría y reporting cross-vertical
---
## 4. VARIABLES DE ENTORNO Y SECRETOS

### Analizar los 22 secretos encontrados (del inventory document)

#### Clasificar las 5 variables System:

| Variable | Clasificación | Destino | Acción recomendada |
|----------|--------------|---------|-------------------|
| GOOGLE_CLIENT_ID | SYSTEM_SECRET | `punto-cero-system-core` vault | Migrar a vault antes FASE 1 |
| GOOGLE_CLIENT_SECRET | SYSTEM_SECRET | `punto-cero-system-core` vault | Migrar a vault antes FASE 1 |
| TOKEN_ENCRYPTION_KEY | SYSTEM_SECRET | `punto-cero-system-core` vault | Migrar a vault antes FASE 1 |
| ACCESS_RESOLVER_SHADOW_MODE | SYSTEM_SECRET | `punto-cero-system-core` vault | Migrar a vault antes FASE 1 |
| ENVIRONMENT | SYSTEM_SECRET | `punto-cero-system-core` vault | Migrar a vault antes FASE 1 |

#### Clasificar las 14 variables Legal:

| Variable | Clasificación | Destino | Acción recomendada |
|----------|--------------|---------|-------------------|
| MONGO_URL | LEGAL_SECRET | `punto-cero-legal` | Permanecer, no migrar |
| DB_NAME | LEGAL_SECRET | `punto-cero-legal` | Permanecer, no migrar |
| SECRET_KEY | LEGAL_SECRET | `punto-cero-legal` | Permanecer, no migrar |
| JWT_SECRET | LEGAL_SECRET | `punto-cero-legal` | Permanecer, no migrar |
| GEMINI_API_KEY | LEGAL_SECRET | `punto-cero-legal` | Permanecer, no migrar |
| META_APP_ID | LEGAL_SECRET | `punto-cero-legal` | Permanecer, no migrar |
| META_APP_SECRET | LEGAL_SECRET | `punto-cero-legal` | Permanecer, no migrar |
| META_PHONE_NUMBER_ID | LEGAL_SECRET | `punto-cero-legal` | Permanecer, no migrar |
| META_ACCESS_TOKEN | LEGAL_SECRET | `punto-cero-legal` | Permanecer, no migrar |
| SMTP_HOST | LEGAL_SECRET | `punto-cero-legal` | Permanecer, no migrar |
| SMTP_PORT | LEGAL_SECRET | `punto-cero-legal` | Permanecer, no migrar |
| SMTP_USER | LEGAL_SECRET | `punto-cero-legal` | Permanecer, no migrar |
| SMTP_PASS | LEGAL_SECRET | `punto-cero-legal` | Permanecer, no migrar |
| MP_ACCESS_TOKEN | LEGAL_SECRET | `punto-cero-legal` | Permanecer, no migrar |

#### 3 variables UNKNOWN (sin clasificar):

| Variable | Clasificación | Destino | Acción recomendada |
|----------|--------------|---------|-------------------|
| ENVIRONMENT (definición general) | UNKNOWN | Pendiente | Revisar definición, decidir System o Legal |
| COMMERCE_PAYMENT_HARDENING | UNKNOWN | Pendiente | Clasificar como Business o Legal |
| FASE references | UNKNOWN | Pendiente | Definir contexto, migrar o mantener |

#### Tabla completa:

| Variable | Clasificación | Destino | Acción recomendada |
|----------|--------------|---------|-------------------|
| GOOGLE_CLIENT_ID | SYSTEM_SECRET | `punto-cero-system-core` vault | Migrar antes FASE 1 |
| GOOGLE_CLIENT_SECRET | SYSTEM_SECRET | `punto-cero-system-core` vault | Migrar antes FASE 1 |
| TOKEN_ENCRYPTION_KEY | SYSTEM_SECRET | `punto-cero-system-core` vault | Migrar antes FASE 1 |
| ACCESS_RESOLVER_SHADOW_MODE | SYSTEM_SECRET | `punto-cero-system-core` vault | Migrar antes FASE 1 |
| ENVIRONMENT | SYSTEM_SECRET | `punto-cero-system-core` vault | Migrar antes FASE 1 |
| MONGO_URL | LEGAL_SECRET | `punto-cero-legal` | Permanecer |
| DB_NAME | LEGAL_SECRET | `punto-cero-legal` | Permanecer |
| SECRET_KEY | LEGAL_SECRET | `punto-cero-legal` | Permanecer |
| JWT_SECRET | LEGAL_SECRET | `punto-cero-legal` | Permanecer |
| GEMINI_API_KEY | LEGAL_SECRET | `punto-cero-legal` | Permanecer |
| META_APP_ID | LEGAL_SECRET | `punto-cero-legal` | Permanecer |
| META_APP_SECRET | LEGAL_SECRET | `punto-cero-legal` | Permanecer |
| META_PHONE_NUMBER_ID | LEGAL_SECRET | `punto-cero-legal` | Permanecer |
| META_ACCESS_TOKEN | LEGAL_SECRET | `punto-cero-legal` | Permanecer |
| SMTP_HOST | LEGAL_SECRET | `punto-cero-legal` | Permanecer |
| SMTP_PORT | LEGAL_SECRET | `punto-cero-legal` | Permanecer |
| SMTP_USER | LEGAL_SECRET | `punto-cero-legal` | Permanecer |
| SMTP_PASS | LEGAL_SECRET | `punto-cero-legal` | Permanecer |
| MP_ACCESS_TOKEN | LEGAL_SECRET | `punto-cero-legal` | Permanecer |
| ENVIRONMENT (definición) | UNKNOWN | Pendiente | Definir y clasificar |
| COMMERCE_PAYMENT_HARDENING | UNKNOWN | Pendiente | Clasificar |
| FASE references | UNKNOWN | Pendiente | Definir y decidir |

**Acciones prioritarias:**
1. Extraer 5 System vars a vault punto-cero-system-core antes FASE 1
2. Mantener 14 Legal vars en configuración punto-cero-legal
3. Decidir clasificación 3 UNKNOWN vars antes de ejecución
---
## 3. IDENTITY_RESOLUTION_SERVICE.PY

### Determinar destino final

#### Contexto del documento inventory y preparation:

El `identity_resolution_service.py` tiene lógica:
- email → user_id_core
- legacy_objectid → user_id_core
- Fuentes de confianza: user_id_core (futuro), legacy_objectid (actual), email (productivo)

#### Análisis de destino:

**Opción A: punto-cero-system**
- **Ventaja:** Identidad core disponible para todos los services
- **Desventaja:** No resuelve dualidad Legal/System actual
- **Riesgo:** Poca adopción si Legal no migra

**Opción B: punto-cero-system-core**
- **Ventaja:** Identidad universal, agnóstica a verticales
- **Desventaja:** Requiere decisión de decoupling Legal
- **Riesgo:** Resistencia al cambio en equipo Legal

**Opción C: punto-cero-legal**
- **Ventaja:** Mantiene estado actual
- **Desventaja:** No avanza migración
- **Riesgo:** Bloqueo arquitectura future

#### Recomendación:

**Destino: punto-cero-system-core** (Identity Core Universal)

**Justificación:**
1. user_id_core ya definido como "futuro" en documents previos
2. Permite que Legal y System coexistan con mapping dual temporal
3. Facilita extracción future de medical/business verticals
4. Reduce duplicación de lógica de resolución

#### Cambios necesarios:

1. Migrar lógica a `punto-cero-system-core/identity/resolution_service.py`
2. Crear `punto-cero-legal/identity/mapping_service.py` para compatibilidad dual
3. Actualizar `identity.py` y `user.py` para usar core resolution
4. Validar que legal services puedan usar mapping temporal

#### Riesgos:

- Dualidad de identidad durante transición
- Necesidad de mapping table Firma ↔ user_id_core
- Possible breakage if mapping not validated exhaustivamente
---
## 2. AUTHORIZATION_FOUNDATION.PY

### Determinar pertenencia a System vs división necesaria

#### Contexto del documento inventory y preparation:

El `capability_registry.py` importa de `authorization_foundation`:
- `KNOWN_ACTIONS`, `KNOWN_DOMAINS`, `CapabilityDescriptor`, `PermissionDescriptor`

#### Análisis:

**¿Pertenece completamente a System?**

No necesariamente. Los `KNOWN_ACTIONS` y `KNOWN_DOMAINS` podrían ser base universal, pero contienen referencias que requieren validación.

**¿Debe dividirse?**

Sí, concepto de división vertical es necesario.

#### Separación conceptual:

**SYSTEM_AUTHORIZATION:**
- identity: user identification system (user_id_core, legacy_ids)
- roles base: SYSTEM_ROLES (OWNER, ADMIN, MANAGER, USER, VIEWER)
- permisos universales: KNOWN_ACTIONS base, KNOWN_DOMAINS transversales
- seguridad: encriptación, tokens, sesión

**VERTICAL_AUTHORIZATION:**
- permisos específicos de Legal: case permissions, document permissions, compliance permissions
- permisos específicos de Medical: patient permissions, record permissions, specialty permissions
- permisos específicos de Business: workflow permissions, reporting permissions, commerce permissions

#### Decisión:

`authorization_foundation.py` debe dividirse en:
1. `system_authorization_foundation.py` - core universal
2. `legal_authorization_foundation.py` - vertical legal
3. `medical_authorization_foundation.py` - vertical medical (futuro)
4. `business_authorization_foundation.py` - vertical business (futuro)

Esto permite que `capability_registry.py` importe solo lo necesario por vertical.
# SYSTEM-LEGAL-MIGRATION-DECISION-RESOLUTION.md

**Repositorio objetivo:** `C:\Users\darwi\punto-cero-system`
**Repositorio origen:** `C:\Users\darwi\Documents\punto-cero-legal`
**Core futuro:** `C:\Users\darwi\punto-cero-system-core`

**FASE ACTUAL:** Resolución de decisiones arquitectónicas - No se ejecutará ninguna migración
**Estado:** Code changes: 0 | Files moved: 0 | Migration executed: 0 | Deploy: 0

---
## 1. CAPABILITY_REGISTRY.PY

### Análisis de capacidades encontradas en el inventory y preparation documents

#### Capacidades identificadas:

| Capacidad | Tipo | Contexto |
|-----------|------|----------|
| capability registry management | Sistema | Gestión del registry de capacidades |
| capability definition | Sistema | Definición de capacidades universales |
| capability assignment | Sistema | Asignación de capacidades a users/roles |
| legal: case management | Legal | Gestión de casos legales |
| legal: document processing | Legal | Procesamiento de documentos legales |
| legal: compliance tracking | Legal | Seguimiento de cumplimiento legal |
| medical: patient records | Medical | Futuro: historial médico |
| medical: specialty mapping | Medical | Futuro: mapeo de especialidades |
| business: workflow automation | Business | Futuro: automatización empresarial |
| business: reporting | Business | Futuro: reportes empresariales |

#### Tabla de clasificación:

| Capacidad | Clasificación | Destino | Razón arquitectónica |
|-----------|--------------|---------|---------------------|
| capability registry management | SYSTEM_CAPABILITIES | `punto-cero-system-core` | Motor universale de gestión de capacidades |
| capability definition | SYSTEM_CAPABILITIES | `punto-cero-system-core` | Definiciones universales del ecosistema |
| capability assignment | SYSTEM_CAPABILITIES | `punto-cero-system-core` | Asignación agnóstica a verticales |
| legal: case management | LEGAL_CAPABILITIES | `punto-cero-legal` | Lógica exclusiva dominio jurídico |
| legal: document processing | LEGAL_CAPABILITIES | `punto-cero-legal` | Procesamiento legal específico |
| legal: compliance tracking | LEGAL_CAPABILITIES | `punto-cero-legal` | Cumplimiento normativo legal |
| medical: patient records | MEDICAL_CAPABILITIES | `punto-cero-system-core` (futuro) | Identidad de paciente universal |
| medical: specialty mapping | MEDICAL_CAPABILITIES | `punto-cero-system-core` (futuro) | Mapeo de especialidades médico-legal |
| business: workflow automation | BUSINESS_CAPABILITIES | `punto-cero-system-core` (futuro) | Automatización transversal |
| business: reporting | BUSINESS_CAPABILITIES | `punto-cero-system-core` (futuro) | Reportes ejecutivos transversales |

**Nota:** Las capacidades medical y business son futuras y dependen de decisiones de separación de verticales.