# Mapa técnico de transformación Legal → System/Core

**Fecha de análisis:** 2026-10-26  
**Repositorios revisados:** `punto-cero-legal`, `punto-cero-system`, `punto-cero-system-core`  
**Alcance:** análisis estático de modelos, runtimes, servicios, contratos e imports. No se movió ni modificó código de producto, no se ejecutaron pruebas y no se crearon commits.

## Resumen ejecutivo

El código histórico de Legal contiene conceptos universales valiosos, pero no puede trasladarse en bloque. System Layer tiene una estructura y documentación de frontera, pero las carpetas `identity/`, `authorization/`, `capabilities/` y `contracts/` no contienen implementaciones en la rama revisada. Core L1 sí contiene contratos y runtimes Python para Identity, Authorization, Capability, Context, Organization y Workspace. Estos son runtimes gobernados en memoria, sin persistencia, autenticación web, JWT, política legal ni resolución de usuarios contra la base de datos.

La migración recomendada es por separación de responsabilidades:

1. **Core L1** conserva contratos neutrales y runtimes puros existentes. No se copia encima código Pydantic/Mongo de Legal.
2. **System Layer** debe implementar adaptadores productivos de identidad, autenticación, persistencia, autorización y composición de contexto que consuman Core.
3. **Legal L2** conserva el modelo de cuenta de la aplicación durante la transición, el login/JWT actual hasta que exista reemplazo probado, la resolución de identificadores legacy como adaptador transitorio, y todos los roles/permisos de Firma y reglas jurídicas.
4. La eliminación de modelos o servicios de Legal solo procede después de que System tenga API y persistencia reales, los consumidores hayan migrado y los datos/credenciales estén conciliados. Los contratos actuales de Core por sí solos no son reemplazo de producción.

## 1. Identidad y autenticación

### Legal histórico observado

- `backend/models/identity.py` define `UserIdentity`, `ExternalIdentity`, `IdentityMapping` e `IdentityEvent` con Pydantic. Declara `user_id_core`, estados, proveedores externos, mapeos y eventos, pero sus comentarios describen modelos estructurales; no son por sí mismos un almacén global ni una autoridad de autenticación.
- `backend/services/identity_core_service.py` genera/valida identificadores y prepara mapeos/eventos. Está acoplado a modelos y observabilidad de Legal; contiene además resolución de workspace basada en profesión/configuración vertical. No debe trasladarse entero a Core.
- `backend/services/identity_resolution_service.py` es un resolver de compatibilidad: reconoce `user_id_core`, `ObjectId` y email; genera confidencias/timestamps y observabilidad. Importa `bson.ObjectId`; la variante DB usa el modelo de usuario/almacén de Legal. El comentario del archivo dice que no cambia JWT/login y que el resolver DB no está cableado a una ruta. No es una autoridad universal de identidad ya operativa.
- `backend/services/auth_identity_integration_service.py` compone `SystemContext` y autorización vía servicios locales; valida un conjunto de verticales y depende de módulos de Legal.
- `backend/models/user.py` mezcla `Presentation` (perfil de presentación reutilizable) con `UserBase`/`User` de aplicación: `EmailStr`, `ObjectId`, email, nombre, contraseña/cuenta, roles y perfil vertical. No es un contrato universal puro.
- La autenticación/JWT y las rutas siguen en `backend/routes/auth.py` y `backend/utils/auth.py`; las rutas importan `models.user` y mantienen el flujo actual. Core no provee autenticación OAuth, emisión/validación JWT, sesiones web ni gestión de credenciales.

### System/Core actual y compatibilidad

- Core `core/identity/contract.py` define `IdentityReference`, `IdentityAffirmation` y estados `IDENTIFIED/UNKNOWN/INVALID/UNAVAILABLE`.
- Core `core/identity/runtime.py` afirma una referencia únicamente después de una resolución de consumidor previa; usa un registro inmutable en memoria. No modela persona/cuenta, proveedor externo, email, credencial, mapeo legacy o persistencia.
- System Layer no tiene código en `identity/` en esta rama. Su matriz S9 clasifica la gestión de usuarios y autenticación real como pendiente.
- Core no tiene equivalente directo a `UserIdentity`, `ExternalIdentity`, `IdentityMapping` o `IdentityEvent`. Los registros `IdentityRecord` de Legal `backend/core/registry/models.py` son otra abstracción: referencia de catálogo/registro, no cuenta completa, secreto ni autenticador.

### Decisión de destino

| Elemento | Destino recomendado | Transformación |
|---|---|---|
| Identificador canónico y estado de identidad | Contrato/API universal de System, respaldado por Core Identity solo para afirmación de identidad en el flujo | Definir contrato de cuenta/identidad global versionado. No asumir que `IdentityReference` representa un usuario persistido. |
| Credenciales, OAuth, JWT, recuperación y sesiones | System Layer | Crear servicio productivo y adaptadores de proveedor; Core no debe recibir secretos ni protocolo web. |
| `ExternalIdentity`, `IdentityMapping` | System Layer como modelos de persistencia/servicios; Legal como adaptador de IDs legacy | Normalizar los tipos de proveedor y fuentes; imponer unicidad `(provider, provider_user_id)` y `(source_system, source_id)` en almacenamiento. |
| `identity_resolution_service.py` | Adaptador transitorio en Legal hasta que System publique API estable | Cambiar luego a cliente/puerto de System; mantener resolución `ObjectId/email → user_id_core` durante migración de datos. No promover heurísticas/confidence a Core Runtime. |
| `identity_core_service.py` | Dividir: generación/mapping universal a System; elección de workspace por profesión a Legal o configuración vertical | Eliminar dependencias `constants.verticals`, tenant de Legal y observabilidad local de la parte universal. |
| `Presentation` y submodelos | Contrato de perfil universal en System si otros productos lo consumen; de otro modo mantener como perfil de Legal | Extraer solo el submodelo de presentación. No trasladar `User`, auth fields, enums de roles ni BSON ObjectId. |
| Login y JWT existentes | Legal temporalmente; System como autoridad final | No eliminar hasta migrar login, sesiones, claims, refresh/revocación y compatibilidad de todos los consumidores. |

**Conclusión de identidad:** el modelo histórico `UserIdentity` parece universal por intención, pero su implementación es una especificación Pydantic sin persistencia y Core Identity tiene un propósito distinto. Se requiere una API de identidad productiva en System y un contrato explícito de cuenta/identidad antes del movimiento. No existe equivalencia uno-a-uno para copiar archivos.

## 2. Autorización

### Legal histórico observado

- `backend/models/rbac.py` implementa `FirmRole`, módulos y permisos de Firm OS, matriz `ROLE_PERMISSIONS`, `get_role_permissions`, `check_permission` y `check_module_access`. Sus objetos incluyen `firm_id`, módulos Cases/Finance/Legal y roles como `FIRM_OWNER`, `PARTNER`, `LAWYER`, `PARALEGAL`, `FINANCE` y `HR`; es RBAC vertical/legal, no universal.
- `backend/models/authorization.py` define `PermissionScope`, `Role` y `UserAuthorization`, pero contiene scopes/roles de sistema y verticales en un esquema Pydantic. Se superpone conceptualmente con `rbac.py` y otros servicios, sin ser el motor central de Legal.
- `backend/models/authorization_foundation.py` define vocabulario de dominios y acciones, `PermissionDescriptor`, `CapabilityDescriptor`, solicitudes/decisiones. Incluye `legal`, `medical`, `one`, `system`; usa Pydantic y conoce `IdentityContext` de Legal. `evaluate()` siempre responde `UNKNOWN` con `no_policy_engine`, por lo que no sustituye el enforcement productivo.
- `backend/services/authorization_core_service.py` y `backend/middleware/permission_layer.py` sí enlazan a los roles/permisos operativos de Legal.
- `backend/services/core_authorization_runtime.py` enlaza `IdentityContext`, `authorization_foundation` y `capability_registry`; es un runtime local del proyecto Legal y no es el runtime de autorización de Core L1.

### System/Core actual y compatibilidad

- Core `core/authorization/contract.py` define una petición de acción opaca fundada en contexto y decisión inmutable (`AUTHORIZED`, `DENIED`, `INVALID`, `INDETERMINATE`).
- Core `core/authorization/runtime.py` valida la base/contexto y consulta reglas registradas; no conoce usuarios, roles, nombres de vertical ni permisos de negocio. No es un motor RBAC de cuentas ni almacena políticas de Legal.
- Core `core/capability` puede resolver una capacidad después de una autorización favorable. No contiene la matriz de roles de firma.
- System Layer `authorization/` y `capabilities/` están vacíos en la rama revisada; aún no hay implementación de políticas ni puente productivo hacia Core.

### Arquitectura final

- **Universal/System:** administración de políticas y reglas universales, asignación/alcance de autorización, integración con identidad y contexto, API/adaptador productivo y auditoría. Core conserva los contratos neutrales y la evaluación pura. Si la política se expresa en roles, su vocabulario base pertenece a System, pero no debe incorporar roles de firma.
- **Legal:** catálogo de `FirmRole`, permisos jurídicos (`cases.*`, `documents.*`, `finance.*`), relación usuario-firma, reglas de acceso por expediente/cliente, y adaptación de los permisos al formato de acción/referencia aceptado por System/Core.
- **No mover** `rbac.py` como paquete universal. Extraer solo vocabulario técnico que se demuestre neutral; hoy el archivo es Legal.

### Decisión de migración

`authorization_foundation.py` debe dividirse. Sus formas neutrales podrían convertirse en contratos/API de System; la política/evaluación debe implementarse en System Layer y consumir Core. Los vocabularios `legal.*` y `medical.*` deben registrarse como capacidades/acciones de sus respectivas verticales, sin que Core tenga una lista cerrada de verticales. El evaluator `UNKNOWN` no debe confundirse con la autorización actual de middleware. `authorization.py` requiere auditoría de usos antes de retirar: roles/scopes duplicados no son equivalentes automáticamente a FirmRole/RBAC.

## 3. Capability Registry

### Legal histórico observado

`backend/models/capability_registry.py` define `PermissionDefinition`, `CapabilityDefinition`, `CapabilityRegistry`, validaciones de forma y semillas `legal_capabilities()`/`medical_capabilities(specialty)`. Importa `KNOWN_ACTIONS`, `KNOWN_DOMAINS`, `CapabilityDescriptor` y `PermissionDescriptor` de `authorization_foundation.py`. Contiene reglas de especialidad Medical y vocabulario cerrado compartido. Es catálogo contractual en Legal; sus propios comentarios niegan enforcement, conexión a usuarios y decisiones de autorización.

### Core actual

Core `core/capability/contract.py` declara capacidades opacas identificadas por id/versión/estado y resultados de resolución. `core/capability/runtime.py` implementa registro inmutable en memoria y resolución por referencia después de decisión favorable. Es un registro genérico, neutral y no persistente. No representa directamente el esquema enriquecido de Legal (`domain/resource/action/vertical/owner/specialty`) ni registra capacidades de forma distribuida entre despliegues.

### Contrato recomendado

- El **contrato universal** debe mantener identidad estable, propietario/vertical como metadatos gobernados si System los necesita, versión y estado. Core puede mantener referencias opacas y resolución neutral; el catálogo global persistente, autorización de registro y API de administración corresponden a System Layer.
- Cada **vertical registra** sus propias capacidades: Legal conserva definiciones de firma, casos y documentos; Medical conserva las suyas. No se debe mantener un único archivo Legal con semillas Legal+Medical.
- `CapabilityRegistry` de Legal no se copia tal cual. Se transforma en adaptador/migrador de datos para importar las capacidades Legal al contrato/API universal, preservando IDs y versiones. La especialidad médica pasa al registro Medical.
- No existe aún un registro compartido productivo en System/Core que distribuya o persista entradas de verticales; debe crearse en System Layer si el producto requiere un catálogo central.

## 4. Context, workspace, organization y tenancy

### Legal histórico observado

- `backend/core/registry/models.py`, repository, snapshot loader y versioning modelan registros Pydantic de `IdentityRecord`, `TenantRecord`, `VerticalRecord`, `SpecialtyRecord`, `WorkspaceRecord`, `MembershipRecord`, `ExternalReference` y snapshot.
- `backend/core/registry/core_context_resolution_foundation.py` resuelve candidatos contra esos repositorios y verifica coherencia identity/workspace/tenant/vertical/specialty. Es lógica de catálogo y resolución universal mezclada en el backend de Legal; su implementación se apoya en modelos/repositorios del propio árbol Legal.
- `backend/models/system_context.py`, `identity_context.py`, `workspace_context.py`, `core_context.py` y servicios de pipeline/consumer son contextos de ejecución de la app; incluyen representaciones y estados que usan rutas, middleware, autorización y servicios Legal. No equivalen directamente a `BuiltContext` de Core.
- `identity_core_service.py` mapea profesión a workspace (incluyendo perfiles Legal/Medical), regla que debe ser propiedad de cada vertical/configuración, no una regla universal hardcodeada.

### System/Core actual

- Core `core/context` compone una determinación de consumidor resuelto y una identidad activa; no busca tenant, workspace, organización ni membresía.
- Core `core/workspace` define contrato/registro de workspace; Core `core/organization` define organización y su registro. Son referencias estructurales neutrales sin base de datos.
- Core no tiene paquete/contrato dedicado `tenant` en el árbol revisado. Tampoco su context runtime consulta los registros Organization/Workspace.
- System Layer documenta tenancy, workspace, organización y contexto como responsabilidad System, pero las carpetas raíz observadas no contienen la implementación correspondiente.

### Propiedad final

- **Core L1:** contratos puros e inmutables de Organization, Workspace, Identity, Context y capacidades ya presentes; puede recibir un contrato neutral de tenant/membership si la gobernanza lo requiere. Core no debe conectarse a Mongo ni elegir workspace por rol/profesión.
- **System Layer:** resolver/persistir organización, tenant, membresía y workspace; validar relaciones y construir el contexto operativo integrando determinaciones Core; exponer APIs/SDK a verticales.
- **Legal:** suscribe la pertenencia de usuario-firma, preferencias y reglas de selección de workspace propias del dominio; envía referencias/atributos requeridos por contrato, sin administrar el catálogo global.

`backend/core/registry` es candidato a **adaptación**, no a `git mv` ciego: separar modelos neutrales y convertirlos al contrato Core; mover orquestación/persistencia al servicio System; dejar la resolución de especialidad/reglas de producto en el adaptador vertical. Antes se debe revisar compatibilidad semántica de `TenantRecord` con Organization/Workspace y diseñar el tipo Tenant ausente en Core. Workspace y organization no deben fusionarse: Core explícitamente los trata como conceptos distintos.

## 5. Tabla de dependencias y acciones

| Componente Legal | Reemplazo System/Core actual o destino | Acción recomendada |
|---|---|---|
| `backend/models/identity.py` | Core `core/identity` solo cubre referencia/afirmación; no hay modelo persistente equivalente | Dividir. Diseñar modelo/API de identidad de cuenta en System; portar campos universales compatibles. Mantener compatibilidad Pydantic en Legal hasta completar consumidores. |
| `backend/models/user.py` | Ninguno completo; Core no administra usuarios | Extraer `Presentation` únicamente si es universal. Mantener modelo de cuenta/login y compatibilidad BSON en Legal durante migración. |
| `backend/services/identity_core_service.py` | Core Identity + futuro Identity Service de System | Separar generación/mapping universal a System; dejar workspace por profesión en Legal; reemplazar imports/observabilidad local al adaptar. |
| `backend/services/identity_resolution_service.py` | Ninguno productivo; Core Identity no busca usuarios ni email/ObjectId | Mantener como adapter transitorio; System debe publicar resolver/persistencia. Crear mapping legacy y plan de migración antes de retirar. |
| `backend/services/auth_identity_integration_service.py` | Core Identity/Context/Authorization más futura API System | Reemplazar orquestación local por cliente/adaptador System; conservar transformación de claims y DTOs propios de Legal en borde. |
| `backend/models/authorization.py` | Core Authorization define decisión genérica, no roles/asignaciones | Clasificar cada uso. Dividir scopes universales de roles/permiso legal; no trasladar íntegro. |
| `backend/models/rbac.py` | Ninguno universal; futura API de policies en System/Core | Mantener en Legal como política de firma; adaptar checks a contrato/API de autorización System. No mover matriz ni roles. |
| `backend/models/authorization_foundation.py` | Core Authorization y Capability son contratos parciales compatibles solo a nivel de resultado opaco | Separar descriptores/esquemas universales, namespaces verticales y motor. No portar su evaluator que solo da `UNKNOWN` como sustituto. |
| `backend/models/capability_registry.py` | Core `core/capability` registro puro en memoria | Transformar semillas Legal a registro vertical/API System; retirar semillas Medical de Legal y migrarlas al repositorio Medical. No duplicar catálogo central. |
| `backend/services/core_authorization_runtime.py` | Core `AuthorizationRuntime` + `CapabilityRegistry`; no tienen policy/product adapters | Mantener hasta integración. Después eliminar runtime solapado de Legal si System ejecuta los mismos casos con política y controles aprobados. |
| `backend/core/registry/models.py` y repository/snapshot/versioning | Core Organization/Workspace y futuros contratos Tenant/Membership; sin persistencia | Adaptar modelos por equivalencia semántica; no mover todo. Datos y repositorio productivo deben quedar en System. |
| `backend/core/registry/core_context_resolution_foundation.py` | Core Context compone etapas, no resuelve los registros de Legal | Separar resolución de catálogo a System; reducir Core a contrato/runtime puro y delegar specialty/workspace de dominio. |
| `backend/models/system_context.py`, `identity_context.py`, `workspace_context.py`, `core_context.py` | Core `BuiltContext` no tiene los mismos campos ni ciclo; System Layer aún no implementa DTO | Definir DTO/adaptador y mapeos explícitos. No reemplazar por nombre solamente; migrar los usos de middleware/rutas antes de eliminar. |
| `backend/routes/auth.py`, `backend/utils/auth.py` | Ningún autenticador productivo en Core/System actual | Permanecen en Legal hasta que System implemente y opere login, tokens, sesiones y cutover compatible. Nunca se borran por extraer modelos. |
| `backend/models/case.py`, `firm.py`, `lead.py`; `backend/services/legal_os_*` | No aplica | Permanecen en Legal L2; son dominio y procesos jurídicos. |

## 6. Riesgos e incompatibilidades reales

1. **Confundir identidad afirmada con cuenta:** la referencia de Core Identity no reemplaza `UserIdentity` persistente, `User` ni autenticación.
2. **Core no tiene persistencia:** los registros y runtimes encontrados son estructuras en memoria; mover modelos sin almacenamiento, índices, APIs y migración de datos cambia el comportamiento y puede perder unicidad.
3. **Enforcement dividido:** Legal usa middleware/RBAC productivo mientras sus `authorization_foundation.evaluate()` y `core_authorization_runtime` descritos son contractuales/fail-closed. Un cutover al runtime Core tal como está puede rechazar todo o no reproducir permisos actuales.
4. **Semántica diferente de contexto:** `SystemContext`/`IdentityContext` incluyen datos de aplicación/tenant/workspace y estados; `BuiltContext` compone únicamente determinaciones previas. Sustitución directa rompería imports y autorización.
5. **Tenancy incompleta en Core:** existen Organization y Workspace, pero no un contrato Tenant equivalente ni relación/membership integrada a Context. Debe diseñarse sin equiparar `firm_id`, `tenant_id` y `organization_id`.
6. **Catálogo mezclado por vertical:** el registry Legal contiene semillas de Medical y especialidades. Mantenerlo produciría una fuente de verdad vertical dentro de Legal y vocabularios cerrados que no escalan a Business.
7. **Dependencias circulares/de paquete:** Legal importa sus `models.*`, `services.*`, `IdentityContext`, Mongo/BSON, Pydantic y observabilidad en decenas de módulos/tests. Core es biblioteca estándar y `pyproject.toml` declara `dependencies = []`; añadir esos módulos a Core generaría una dependencia hacia backend/Legal incompatible con su frontera.
8. **System Layer vacío respecto al código referido:** los directorios destino de System existen, pero en esta rama no hay implementación en ellos. Los documentos de arquitectura describen objetivos, no sustitutos ejecutables.
9. **Transición de identificadores:** JWT usa/acepta email y ObjectId legacy; cambiar `sub` o resolver solo `user_id_core` requiere doble lectura controlada, enlaces únicos, telemetría sin PII y estrategia de rollback.
10. **Autorización de firma sensible:** convertir roles en acciones debe preservar organización/firma, relación con expediente, propiedad del caso, alcance de cliente, finanzas y excepciones. Un mapeo simple `FirmRole → SYSTEM_ROLES` perdería contexto.
11. **Contratos públicos/Core frozen:** no modificar contratos publicados solo para encajar clases históricas. Versionar extensión/adapter y verificar manifiesto/SDK de Core.
12. **Archivos preexistentes y reportes históricos:** los repositorios tienen cambios y archivos no rastreados previos. Cualquier futura fase debe preservar esos cambios y distinguir reportes de estado de evidencia Git real.

## 7. Qué existe, qué debe crearse y qué se puede retirar

### Ya existe en Core

- Runtime/contratos neutrales en Python para Identity (afirmación), Authorization (juicio genérico), Capability (resolución), Context (composición), Organization y Workspace.
- Registro organizacional/workspace inmutable en memoria; no proveedor persistente.

### Ya existe en Legal y es candidato a transformación

- Modelos de identidad y mapping con `user_id_core`, proveedores y eventos.
- Resolución de compatibilidad email/ObjectId/user_id_core.
- Vocabulario de capacidades y descriptores de permisos.
- Registro de tenant/workspace/vertical/membership y resolución de contexto.
- RBAC de firma y contexto que ya consumen rutas/middleware.

### Se debe crear antes del movimiento/eliminación

- API/contrato de System para identidad de cuenta persistente y enlace de identidades externas/legacy; el runtime Identity de Core no cubre esto.
- Servicio productivo de autenticación/sesión en System y contrato de claims/transición JWT.
- Persistencia System para organization/tenant/workspace/membership y registro de capacidades; constraints de unicidad y auditoría.
- Policy adapter/engine System que aplique políticas registradas y consuma Core Authorization, con traducción de permisos Legal y pruebas de paridad.
- Adaptador/SDK Legal para consumir contratos System; DTOs de contexto y mapeos de roles/capacidades con versionado.
- Estrategias de doble lectura/escritura, backfill, observabilidad sin exposición de secretos/PII y rollback por cada agregado.

### Se podría eliminar de Legal después del cutover

Solo después de demostrar paridad y verificar cero referencias/imports activos:

- `backend/models/identity.py` y servicios universales de identity, si System publica y opera los reemplazos y Legal usa su API.
- `backend/models/authorization.py` y runtime/foundation duplicados, tras trasladar contratos universales y comprobar que ninguna ruta/test los requiere.
- `backend/models/capability_registry.py` y sus semillas Legal, tras registro central y datos de Legal versionados; seeds Medical deben estar en Medical antes de quitar.
- `backend/core/registry/*` y resolución de contexto tras migrar catálogo/datos, API System y adaptadores; no borrar los datos antes de validar conciliación.
- Contextos locales universales únicamente cuando sus consumidores estén migrados; mantener en Legal los objetos de dominio y autorización de firma.

No se recomienda eliminar `User`/login de Legal en la primera fase física si System aún no ofrece autenticación de producción. Tampoco `rbac.py`, políticas de firma, modelos Case/Firm/Lead o Legal OS pertenecen al retiro universal.

## 8. Orden sugerido para la futura fase física

1. Acordar contrato y propiedad de cuenta, autenticación, Tenant/Membership y registro persistente de capacidades.
2. Implementar y probar API System/Core sin importar módulos de Legal; verificar dependencia unidireccional.
3. Publicar cliente/SDK y adaptador Legal con versiones explícitas.
4. Migrar primero registros no sensibles (catálogo/capacidades) y después identidades/membresías, con conciliación/rollback.
5. Hacer dual-read temporal de identidad y comparar decisiones RBAC sin cambiar enforcement.
6. Migrar middleware/endpoints por ruta, medir paridad y resolver roles/scopes ambiguos.
7. Retirar módulos legacy únicamente tras búsqueda de imports/consumidores y pruebas completas en System y Legal.

**Estado de esta fase:** análisis técnico documentado; migración física pendiente de aprobación explícita de la siguiente fase.
