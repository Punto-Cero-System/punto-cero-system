# Legal → System Migration Reconciliation

**Proyecto auditado:** Punto Cero System  
**Repositorio System:** `C:\Users\darwi\punto-cero-system`  
**Repositorio de origen:** `C:\Users\darwi\Documents\punto-cero-legal`  
**Tipo:** auditoría estática comparativa, solo lectura de código/repositorios  
**Resultado:** se creó únicamente este informe. No se modificó código, no se movieron/copiaran componentes, no se instalaron dependencias ni se ejecutaron migraciones, pruebas, commits o pushes.

## 1. Resumen ejecutivo

**La transferencia de responsabilidades universales de Legal a System está iniciada conceptualmente y parcialmente representada en código, pero no está cerrada como migración funcional.**

La evidencia no permite afirmar que los componentes universales históricos se hayan movido físicamente desde el checkout actual de Legal al checkout actual de System. Los archivos fuente correspondientes que existen en ambos repositorios tienen contenidos distintos; el historial/documentación consultados tampoco acreditan un cambio de nombre o una transferencia archivo por archivo. El reporte histórico S10.17 indica que se institucionalizó un repositorio Core separado y explícitamente que no se migraron consumidores ni se modificó el Core. S10.19 describe la institucionalización del repositorio Legal, no una transferencia de código.

Sí existe en System una **reimplementación parcial** de varias responsabilidades: contratos neutrales TypeScript, resolvers/providers configurables, un `AuthorizationEngine`, estructuras de contexto y modelos/servicios Python. Sin embargo, los providers inspeccionados dependen de datos inyectados o mapas en memoria; los modelos de contexto y workspace declaran límites de solo lectura; los adaptadores PostgreSQL revisados son interfaces. No se verificó un servicio/API productivo que una autenticación, provisioning, persistencia, autorización y entrega de contexto a los consumidores.

Por lo tanto:

- **Componentes universales ya presentes en System:** contratos y foundations de identidad, organización, workspace, membresía, licencia/entitlement, asignación de consumer, contexto, autorización y adaptadores.
- **Estado más común:** duplicado entre Legal y System o parcialmente reimplementado; no equivale a transferencia completa.
- **No se encontró una responsabilidad universal completa y demostrada de extremo a extremo** que pueda darse por cerrada sin trabajo adicional.
- **Legal debe conservar** expedientes, clientes jurídicos, documentos y flujos profesionales. Su facturación de servicios jurídicos no debe confundirse con las licencias/entitlements universales de System.

## 2. Alcance, método y límites de evidencia

Se contrastaron inventarios y reportes históricos con archivos actuales, contratos, servicios, providers, adapters, pruebas presentes y ramas visibles. También se compararon hashes SHA-256 de ocho pares de archivos con la misma ruta relativa en ambos repositorios; los ocho pares resultaron distintos.

### Estado de los repositorios durante la revisión

- Legal estaba en `migration/legal-to-system`, `HEAD 80b1ef6`; `main` e `institutional/main` apuntaban al mismo commit. El árbol de cambios rastreados estaba limpio, pero los inventarios y reportes históricos citados en este documento aparecían como archivos no rastreados.
- System estaba en `migration/legal-to-system` con cambios locales preexistentes y numerosos archivos nuevos no rastreados en los paquetes auditados. No se atribuye ninguno de esos cambios a esta auditoría. La conclusión describe el snapshot de trabajo, no un checkout limpio ni una revisión de autoría.
- No se ejecutaron pruebas ni builds. Se inspeccionaron archivos de prueba, pero su presencia no se presenta como resultado de ejecución.
- No se consultaron secretos ni se verificó un entorno desplegado.

### Evidencia histórica con cautela

- [`SYSTEM-LEGAL-MIGRATION-INVENTORY.md`](../../../Documents/punto-cero-legal/SYSTEM-LEGAL-MIGRATION-INVENTORY.md) propone extracciones y contiene casillas/fases pendientes; es un archivo no rastreado, no una prueba de ejecución.
- [`SYSTEM-EXTRACTION-INVENTORY.md`](../../../Documents/punto-cero-legal/SYSTEM-EXTRACTION-INVENTORY.md) señala que no encontró componentes listos para extraerse sin adaptación y que `backend/core/` dentro de Legal no prueba el contenido del Core oficial.
- [`S10.17_CORE_MIGRATION_REPORT.md`](../../../Documents/punto-cero-legal/S10.17_CORE_MIGRATION_REPORT.md) afirma que se institucionalizó `punto-cero-system-core` conservando su SHA e indica expresamente que no se migró ningún consumidor ni se modificó código del Core. Es un reporte no rastreado.
- [`S10.19_LEGAL_INSTITUTIONAL_MIGRATION_REPORT.md`](../../../Documents/punto-cero-legal/S10.19_LEGAL_INSTITUTIONAL_MIGRATION_REPORT.md) describe la institucionalización del repositorio Legal, conservando el historial y sin cambios de código/arquitectura. También es no rastreado.
- El historial visible de Legal termina en `80b1ef6` (“checkpoint(legal): consumer architecture ready”). No se observó evidencia Git de renombres de los componentes auditados de Legal hacia System.

## 3. Estados usados

La columna Estado usa únicamente los valores solicitados:

- `MIGRATED_COMPLETE`: la responsabilidad está correctamente implementada en System y hay evidencia de integración funcional suficiente.
- `MIGRATED_PARTIAL`: hay una implementación equivalente en System, pero es incompleta o no está integrada operacionalmente.
- `NOT_MIGRATED`: la responsabilidad universal requerida sigue solo en Legal; no se encontró equivalente suficiente en System.
- `LEGAL_KEEP`: es responsabilidad propia del dominio jurídico y debe permanecer en Legal.
- `DUPLICATED`: hay componentes que cubren la misma responsabilidad en ambos repositorios y la autoridad no está reconciliada.
- `REVIEW_REQUIRED`: el inventario/procedencia o el límite de responsabilidad no se puede determinar con evidencia suficiente.

Una clasificación `MIGRATED_PARTIAL` describe cobertura funcional parcial, **no certifica** que los archivos hayan sido copiados o movidos. “Implementación en System” se refiere al snapshot actual de trabajo.

## 4. Inventario histórico de origen

Los inventarios consultados identifican como candidatos universales o compartidos:

- Identidad canónica, mappings, identidad externa y contexto de identidad.
- Core Registry declarativo: identities, tenants, workspaces, memberships, verticales, especialidades y referencias externas.
- Organización/tenant, workspace, membresía y resolución de contexto.
- Autorización, roles/scopes globales y capability catalog.
- Core context, sesión lógica, entrada global y proyecciones/adapters de consumidores.
- Consumer snapshots y adapters Legal/Medical/One.
- Events/audit y elementos genéricos de System.
- Suscripciones, planes y billing aparecen en documentos históricos, pero su clasificación debe separarse por semántica: licencia/entitlement de acceso es System; honorarios, facturas y cobro de servicios jurídicos son Legal.

El inventario también marca como mezclados o pendientes `backend/models/user.py`, autenticación, RBAC, servicios de identity y configuración/secrets. La clasificación histórica no es prueba de que esos archivos se hayan extraído: los componentes de código enumerados siguen presentes en Legal, mientras que los reportes/inventarios son archivos no rastreados. Directorios y documentación históricos requieren verificar su propia procedencia.

## 5. Matriz comparativa

| Componente histórico Legal | Responsabilidad | Implementación actual System | Estado | Evidencia | Acción necesaria |
|---|---|---|---|---|---|
| Core Registry: `backend/core/registry/{models.py,core_registry_repository.py,core_registry_snapshot_loader.py}` | Validar snapshots de identidad, tenant, workspace, membresía, vertical/especialidad y referencias. | Contratos de entidades y resolvers/providers configurables; no se encontró un Core Registry relacional o durable equivalente. | `MIGRATED_PARTIAL` | Legal: [models.py](../../../Documents/punto-cero-legal/backend/core/registry/models.py), [core_registry_repository.py](../../../Documents/punto-cero-legal/backend/core/registry/core_registry_repository.py). System: [foundation contracts](../../packages/contracts/src/foundation/index.ts), [CoreProviders.ts](../../packages/context-engine/src/governance/CoreProviders.ts). El repositorio Legal se construye desde registros en memoria. | Definir un solo registry autoritativo en System y persistirlo; conservar validaciones útiles del snapshot sin duplicar catálogo ni incluir lógica de vertical. |
| Resolución de contexto del Core Registry | Resolver identity → membership → workspace → tenant → vertical/especialidad. | Context engine puede resolver referencias cuando los providers reciben registros configurados; no está conectado a un almacén productivo. | `MIGRATED_PARTIAL` | Legal: [core_context_resolution_foundation.py](../../../Documents/punto-cero-legal/backend/core/registry/core_context_resolution_foundation.py). System: [CoreProviders.ts](../../packages/context-engine/src/governance/CoreProviders.ts). | Integrar el resolver con repositorios persistentes y selección explícita de workspace cuando haya varios candidatos. |
| Modelo `UserIdentity`, identidad externa, mapping y events | Identidad canónica del usuario y vínculos externos/legacy. | Hay modelos Python, contratos TypeScript y una ruta de mapping/resolución estructural; no se verifica autoridad única ni persistencia. | `DUPLICATED` | [identity.py Legal](../../../Documents/punto-cero-legal/backend/models/identity.py) y [identity.py System](../../backend/models/identity.py) tienen SHA distintos. [IdentityReference.ts](../../packages/contracts/src/foundation/identity/IdentityReference.ts) y [IdentityResolver.ts](../../packages/contracts/src/foundation/identity/IdentityResolver.ts). | Elegir un modelo canónico/versionado; persistir vínculos con unicidad issuer/provider + subject; dejar en Legal solo referencias y datos de perfil jurídico. |
| Identity resolution y asociación de IDs legacy | Resolver un principal autenticado a identidad canónica sin perder compatibilidad con IDs existentes. | Existe estructura de resolución y mapping, pero `resolve_identity_from_db` se documenta como no wireado a rutas; el servicio de mapping es in-memory. | `DUPLICATED` | [identity_resolution_service.py Legal](../../../Documents/punto-cero-legal/backend/services/identity_resolution_service.py); [identity_resolution_service.py System](../../backend/services/identity_resolution_service.py); [identity_mapping_service.py System](../../backend/services/identity_mapping_service.py). | Hacer que la resolución use la fuente canónica System; incorporar mappings de manera explícita y auditable sin migrar datos de dominio ni confiar en email como autoridad. |
| Login/autenticación real | Validar credenciales/sesiones y emitir una identidad confiable común para consumidores. | No se encontró un login/IdP productivo de System conectado a estos contratos. La identidad TypeScript resuelve un subject ya autenticado; no valida por sí sola el token del IdP. | `NOT_MIGRATED` | Legal mantiene autenticación propia; [auth_identity_integration_service.py](../../../Documents/punto-cero-legal/backend/services/auth_identity_integration_service.py) describe un puente posterior al login, en memoria y sin cambiar el login/JWT existente. | Definir e integrar el boundary de autenticación de System y un proceso de enlace legacy; evitar trasladar credenciales/JWT de Legal como solución de identidad global. |
| `backend/models/user.py` y perfil | Perfil básico y atributos de usuario, con roles/profesión que pueden estar mezclados con Legal. | System contiene un modelo `user.py`, pero no se demostró qué campos son universales ni integración con Identity y el login. | `REVIEW_REQUIRED` | El inventario lo clasifica como System, mientras la auditoría histórica de ownership describe roles de firma mezclados; ambas copias existen y difieren. [user.py Legal](../../../Documents/punto-cero-legal/backend/models/user.py), [user.py System](../../backend/models/user.py). | Separar identidad global de perfil opcional y de roles profesionales; revisar campos y consumidores antes de considerar transferencia completa. |
| Organización/tenant | Propiedad universal, estado y pertenencia de workspaces. | Hay modelos/contracts y resolvers parciales; no se comprobó provisioning durable ni API de administración. Conviven conceptos `tenant` y `organization`. | `DUPLICATED` | [organization/tenant en Core Registry Legal](../../../Documents/punto-cero-legal/backend/core/registry/models.py); [OrganizationReference.ts](../../packages/contracts/src/foundation/organization/OrganizationReference.ts); [Tenant.ts](../../packages/context-engine/src/models/Tenant.ts). | Fijar equivalencia/relación de tenant y organización y mantener una sola autoridad System con relaciones verificables. |
| Workspace universal | Crear, activar, suspender y cerrar espacios vinculados a una organización. | Contrato y provider configurado en memoria. El modelo Python declara explícitamente “NO BD, NO API, NO permisos, NO enforcement”. | `DUPLICATED` | [workspace_foundation.py Legal](../../../Documents/punto-cero-legal/backend/models/workspace_foundation.py), [workspace_foundation.py System](../../backend/models/workspace_foundation.py), [WorkspaceProvider.ts](../../packages/contracts/src/foundation/workspace/WorkspaceProvider.ts), [CoreProviders.ts](../../packages/context-engine/src/governance/CoreProviders.ts). Los archivos Python con la misma ruta relativa tienen hashes distintos. | Implementar persistencia y comandos de ciclo de vida en System; acordar estados canónicos (`closed` vs `archived`, entre otros). |
| Membership universal | Asociación identity–organization/workspace, alcance, estado y roles globales. | `Membership` contractual y resolver/provider en memoria; no hay servicio persistente de invitación, administración o revocación verificado. | `DUPLICATED` | [Membership.ts](../../packages/contracts/src/foundation/membership/Membership.ts), [MembershipResolver.ts](../../packages/contracts/src/foundation/membership/MembershipResolver.ts), [workspace_resolver.py](../../../Documents/punto-cero-legal/backend/services/workspace_resolver.py). | Persistir membresías y roles por scope, validar pertenencia a organización/workspace y definir transiciones auditadas. |
| Core context / vertical context | Construir contexto universal y minimizar la proyección hacia cada consumer. | System contiene modelos Python y `ContextRuntime`; no compone una sesión autenticada desde repositorios productivos. | `DUPLICATED` | [core_context.py Legal](../../../Documents/punto-cero-legal/backend/models/core_context.py) y [core_context.py System](../../backend/models/core_context.py) difieren; [ContextRuntime.ts](../../packages/context-engine/src/models/ContextRuntime.ts) valida referencias estructurales. | Mantener una sola semántica de contexto, separar los datos de dominio y conectar resolución con los providers persistentes. |
| Sesión lógica / session registry | Representar y revocar sesiones asociadas a identidad. | System tiene descriptor `CoreSessionContext`; no se encontró un store/servicio de sesiones global persistente conectado a login. | `MIGRATED_PARTIAL` | [core_session_context.py Legal](../../../Documents/punto-cero-legal/backend/models/core_session_context.py), [CoreSessionContext System](../../backend/models/core_session_context.py). Legal [`session_registry_service.py`](../../../Documents/punto-cero-legal/backend/services/session_registry_service.py) declara almacenamiento en dict en memoria; System no ofrece un equivalente durable verificado. | Distinguir descriptor de sesión de autenticación/session store; definir expiración, revocación y almacenamiento según el IdP elegido. |
| Global entry / selección de destino | Derivar el destino existente desde sesión y contexto validados, sin autorizar ni inventar rutas. | Hay modelos/servicios Python comparables, pero no se demostró un flujo de entrada integrado al API de System y los consumers. | `DUPLICATED` | [global_entry_resolver.py Legal](../../../Documents/punto-cero-legal/backend/services/global_entry_resolver.py), [global_entry_resolver.py System](../../backend/services/global_entry_resolver.py), [GlobalEntryContext](../../backend/models/global_entry_context.py). Los pares inspeccionados difieren en contenido. | Decidir si esta responsabilidad pertenece al Core API o al producto One; exponer solo un contrato estable si la necesitan los demás consumidores. |
| Authorization, roles y policies globales | Resolver acceso global por principal, contexto, consumer, capability y policy. | `AuthorizationEngine` TypeScript implementa evaluación fail-closed con evidencia y policy explícitas; no está conectado a fuentes durables ni a una ruta productiva. | `MIGRATED_PARTIAL` | [AuthorizationEngine.ts](../../packages/consumer-registry/src/authorization/AuthorizationEngine.ts) y sus [tests](../../packages/consumer-registry/src/authorization/AuthorizationEngine.tests.ts); [authorization_foundation.py Legal](../../../Documents/punto-cero-legal/backend/models/authorization_foundation.py) declara que es contractual y no hace enforcement. Los modelos Python con mismo nombre difieren. | Adoptar el motor de System como autoridad única, conectar evidencia persistente y eliminar ambigüedad con RBAC local; no trasladar roles de abogado a Core. |
| Capability Registry | Catálogo/versionado de capabilities y relación con permisos/consumers. | System comprueba capabilities declaradas por consumer y tiene contratos de entitlement; no se verificó un catálogo global persistido y gobernado. | `DUPLICATED` | [capability_registry.py Legal](../../../Documents/punto-cero-legal/backend/models/capability_registry.py) limita `status` a `contractual` y `productive` a `False`; [capability_registry.py System](../../backend/models/capability_registry.py) difiere; [ConsumerUniversal.ts](../../packages/consumer-registry/src/models/ConsumerUniversal.ts). | Elegir catálogo/versionado único. Las verticales declaran capabilities de dominio; System registra referencias y gobierna publicación/acceso, no su semántica interna. |
| Consumer Registry y lifecycle | Registrar, activar, suspender y versionar consumidores compatibles. | El registry TypeScript persiste en `Map`; el bootstrap y las implementaciones no constituyen una fuente multi-instancia. | `DUPLICATED` | Legal: [consumer_snapshot_contract.py](../../../Documents/punto-cero-legal/backend/models/consumer_snapshot_contract.py), [core_consumer_adapters](../../../Documents/punto-cero-legal/backend/services/core_consumer_adapters/). System: [registry/index.ts](../../packages/consumer-registry/src/registry/index.ts), [ConsumerAssignment.ts](../../packages/contracts/src/foundation/consumer/ConsumerAssignment.ts). | Mantener registry y ciclo de vida bajo System; escoger un modelo canónico, persistirlo y distinguir registro/certificación de autorización por request. |
| Adapters de Legal/Medical/One | Validar contexto y proyectar evidencia mínima a consumidores. | System tiene Universal Adapter, pero su mapper convierte `consumerId` en `identity_reference`; esto no representa una identidad de usuario real. | `DUPLICATED` | [adapter_base.py Legal](../../../Documents/punto-cero-legal/backend/services/core_consumer_adapters/adapter_base.py), [AdapterRuntimeMapper.ts](../../packages/universal-adapter/src/transport/AdapterRuntimeMapper.ts). | Corregir el boundary antes de una integración real: principal autenticado y referencias de organización/workspace deben viajar explícitamente; el consumer ID no sustituye al usuario. |
| Licencia y entitlement de acceso | Determinar el producto/capabilities habilitados para organización/workspace. | System define `LicenseReference`, `Entitlement` y providers configurados en memoria; no se encontró provisioning o persistencia conectado. | `MIGRATED_PARTIAL` | [LicenseReference.ts](../../packages/contracts/src/foundation/licensing/LicenseReference.ts), [Entitlement.ts](../../packages/contracts/src/foundation/licensing/Entitlement.ts), [OrganizationLicenseProvider.ts](../../packages/system-commercial/src/governance/OrganizationLicenseProvider.ts). | System debe poseer ciclo de licencia/entitlement, sujeto, vigencia y revocación; integrarlo con la autorización y límites antes de operar. |
| Billing, suscripciones, pagos y facturación de servicios jurídicos | Cobrar, administrar suscripciones o facturar trabajo jurídico. | System tiene modelos/interfaces comerciales; no se encontró pipeline de pago operativo. La facturación jurídica y cobro de honorarios pertenecen al producto Legal. | `LEGAL_KEEP` | Legal mantiene rutas de payment/subscriptions/billing/invoices; su semántica de honorarios y servicios se diferencia de `LicenseReference`/`Entitlement` de System. | Mantener cobros/facturas jurídicos en Legal. Separar explícitamente cualquier suscripción de producto de la licencia de acceso de System; no duplicar autoridad de acceso. |
| Roles de firma y permisos profesionales | Administrar roles como abogado, socio, asistente y acceso a expedientes. | No se encontró el archivo histórico `backend/models/rbac.py` en System; el `AuthorizationEngine` acepta roles como referencias, no define el RBAC profesional de Legal. | `LEGAL_KEEP` | [`rbac.py` Legal](../../../Documents/punto-cero-legal/backend/models/rbac.py) existe; el inventario lo clasifica como “Firm OS roles”. | Conservar roles profesionales en Legal. System gobierna membresía/roles globales de organización y recibe del consumer únicamente la autorización de dominio que este mantenga. |
| Casos, clientes jurídicos, documentos y workflows legales | Operación de dominio Legal. | No corresponde al Core universal. | `LEGAL_KEEP` | Modelos y rutas de Legal de casos/clientes/documentos; [LEGAL-HISTORICAL-OWNERSHIP-AUDIT.md](../../../Documents/punto-cero-legal/LEGAL-HISTORICAL-OWNERSHIP-AUDIT.md) clasifica estas áreas como dominio jurídico. | Mantener exclusivamente en Legal; usar referencias globales de System sin trasladar datos jurídicos. |
| `backend/models/authorization.py`, `core_event.py` y otros componentes enumerados en inventarios antiguos | Scopes, eventos universales y modelos compartidos. | Hay archivos con los mismos nombres en ambos repositorios; no se verificó equivalencia funcional ni integración completa. | `REVIEW_REQUIRED` | El inventario los lista como candidatos System; ambos checkouts contienen archivos con esos nombres y no se encontró evidencia Git de movimiento de archivo. | Hacer revisión de procedencia y responsabilidad por archivo antes de declararlos migrados; no duplicar ni borrar basándose en el inventario. |

### Resultado de componentes completos

**Ninguna fila se clasifica `MIGRATED_COMPLETE`**: para las capacidades universales revisadas, no se acreditó simultáneamente autoridad única, implementación operativa integrada y persistencia cuando corresponde. Esto no significa que cada modelo o contrato requiera rediseño; varios pueden conservarse como contracts/foundations tras reconciliar su propiedad y semántica.

## 6. Hallazgos sobre duplicación y autoridad

1. **Mismas rutas, distintos contenidos:** los pares `identity.py`, `capability_registry.py`, `authorization_foundation.py`, `core_context.py`, `core_session_context.py`, `workspace_foundation.py`, `workspace_resolver.py` y `global_entry_resolver.py` existen en ambos repositorios y sus SHA-256 difieren. No son copias byte a byte; requieren comparación semántica/versionado.
2. **Identidad:** Legal conserva autenticación de aplicación; System tiene modelos y resolvers que esperan una identidad/principal ya verificado. Un mapping de email o legacy no convierte automáticamente a System en autoridad de login.
3. **Workspace y organization:** el Core Registry de Legal resuelve snapshots en memoria; System ofrece contracts y providers configurables. Ninguno de estos hallazgos prueba un store productivo de provisioning.
4. **Autorización:** el motor TypeScript de System es fail-closed y exige una policy explícita; modelos/foundation en Python y RBAC Legal son piezas distintas. Debe definirse la autoridad global sin absorber autorización de negocio jurídico.
5. **Consumer Registry vs autorización:** validar/registrar un consumer no concede permiso al usuario. La decisión debe seguir evaluándose por request con identidad, workspace, entitlement, asignación y policy.
6. **Adapter:** el mapper System auditado sustituye actualmente la identidad por `consumerId`. Esto es incompatible con la semántica de usuario/principal global y es un bloqueante de integración hasta tener una fuente explícita de identidad.
7. **Licencia vs billing:** System debe resolver licencias y entitlements de acceso; Legal conserva pagos y facturas de sus servicios profesionales. Una suscripción de Legal no debe convertirse implícitamente en una licencia de System.
8. **Worktree System no limpio:** varios contratos, providers y tests relevantes estaban sin rastrear o modificados al auditar. El reporte no adjudica su autoría ni certifica que sus resultados estén integrados en una rama reproducible.

## 7. Destino definitivo por responsabilidad

### System debe poseer

- Identidad global y resolución de sujetos de proveedores autenticadores.
- Mapping explícito de referencias legacy a identidad canónica.
- Organizaciones y workspaces universales, propietarios y membresías.
- Contexto global/workspace y selección de contexto.
- Roles/policies globales y decisión de autorización global.
- Catálogo gobernado de capabilities y referencias de entitlement.
- Consumer registry, assignments y lifecycle.
- Licencias, entitlements y su relación con organizaciones/workspaces.
- Contratos/adapters universales y auditoría transversal de estas operaciones.

### Legal debe conservar

- Expedientes/casos, clientes jurídicos, documentos, firmas, procesos y workflows jurídicos.
- Roles profesionales de firma y permisos de operación sobre recursos jurídicos.
- Facturación de honorarios, pagos y suscripciones de servicios jurídicos, salvo el límite de acceso de producto que System gobierna.
- Los datos y almacenamiento históricos de Legal. Esta auditoría no propone copiarlos ni migrarlos.

## 8. Cobertura cuantitativa por responsabilidad

El porcentaje es una **estimación de cobertura de implementación visible en este snapshot**, no un porcentaje de archivos migrados ni una medida de calidad. Rubrica por dimensión:

- 0%: no se encontró una implementación equivalente.
- 25%: documentación/modelos solamente.
- 50%: contratos más lógica/resolvers en memoria o pruebas unitarias, sin integración durable.
- 75%: servicio integrado y persistencia probada, pero sin operación productiva validada.
- 100%: autoridad única, flujo durable e integrado y evidencia funcional reproducible.

| Responsabilidad | Cobertura estimada | Motivo |
|---|---:|---|
| Identidad global | 50% | Modelos y contracts existen; no se acreditó autenticación global ni store canónico operativo. |
| Organization / tenant | 50% | Modelos y resolvers existen; no se verificó provisioning/persistencia de System. |
| Workspace / memberships | 50% | Contratos, modelos y validación existen; providers inspeccionados son in-memory. |
| Contexto / sesión / entrada | 50% | Estructuras y resolvers presentes; no equivalen a sesión autenticada ni flujo productivo completo. |
| Autorización global | 50% | Motor real y fail-closed con tests presentes; dependencias/policies no conectadas a servicios durables. |
| Capabilities | 50% | Catálogos/contratos declarativos; sin publicación y fuente global persistente demostrada. |
| Consumer registry / adapters | 50% | Registro, lifecycle y adapters parciales; registry in-memory y mapper de identidad incorrecto para usuario final. |
| Licenses / entitlements | 50% | Contratos y evaluador configurado; no se encontró ciclo de vida/persistencia comercial integrado. |
| Persistencia/API/composición de extremo a extremo | 0% | Interfaces de repositorio, sin implementación de DB ni API/composición verificada para este flujo. |
| **Cobertura agregada** | **44.44%** | Promedio simple de las ocho áreas con foundations (8 × 50%) más persistence/API/e2e (0%), dividido por 9. |

La agregación se ofrece para planificación, no como certificación. La cobertura de **migración física demostrable** es distinta: **no se verificó un movimiento de archivos de Legal a este System checkout**.

## 9. Trabajo pendiente priorizado

| Prioridad | Tarea | Evidencia de cierre requerida |
|---|---|---|
| P0 | Acordar cuál repositorio es autoridad: `punto-cero-system` frente a `punto-cero-system-core`, y fijar un baseline limpio de ambas fuentes. | Revisión de ramas/commits y una decisión de propiedad/versionado aprobada; no solo un reporte de institucionalización. |
| P0 | Reconciliar contratos/modelos duplicados y estados de identity, organization, workspace, memberships, context y events. | Matriz campo/semántica/compatibilidad; un contrato canónico por responsabilidad; sin cambios a Legal durante esta auditoría. |
| P0 | Resolver el principal del Adapter: identidad autenticada explícita, no `consumerId`. | Prueba de request consumer con identity/workspace/license/assignment distintos y correlacionados correctamente. |
| P1 | Conectar identidad System a un proveedor de autenticación y resolver mappings legacy de forma controlada. | Tests para issuer/subject, usuario desconocido, suspendido, asociación duplicada y revocación; login legacy no se rompe. |
| P1 | Crear repositorios durables y schema versionado para identity, organization, workspace, membership, consumer, license, entitlement y audit. | FKs, unicidades, transacciones y tests de concurrencia/aislamiento; backup/restore demostrado antes de usar datos reales. |
| P1 | Implementar comandos de provisioning/administración de organization y workspace, incluyendo owner y membresías iniciales. | Creación atómica; multi-workspace; invitar/revocar miembro; suspensión/reactivación/cierre auditados. |
| P1 | Unificar consumer registry y assignment con capabilities/policies persistentes. | Legal, Medical y Business registrados/activados explícitamente; prueba de deny-by-default y revocación. |
| P1 | Conectar el AuthorizationEngine con fuentes System persistentes y una única policy authority. | Flujos allow/deny ejecutables de extremo a extremo, incluyendo estados/fechas inválidas y cuotas si se habilitan. |
| P2 | Definir límites de producto comercial: billing Legal vs license/entitlement System. | Contrato que distingue cobro, suscripción, licencia, plan y acceso; conciliación sin otorgamiento implícito. |
| P2 | Revisar profiles, RBAC, audit y core-event históricos archivo por archivo. | Decisión `System`, `Legal` o compartido con owner; evitar copiar roles de práctica jurídica al Core. |
| P2 | Integrar adapters de cada consumer y ejecutar suites en CI desde un checkout reproducible. | Evidencia de compatibilidad para Legal, Medical y Business sin trasladar datos de dominio al Core. |

## 10. Veredicto final

### ¿Qué recibió System de Legal?

**No se acredita una migración física completa de los archivos universales de Legal a este checkout de System.** La historia documenta la creación/institucionalización separada de repositorios, no el traslado de los consumidores o de los componentes auditados. Los inventarios históricos estaban sin rastrear y conservan tareas de extracción/revisión.

System **sí contiene implementaciones equivalentes o reescrituras parciales** de identity, workspace/context, autorización, capabilities, consumer registry/adapters y licensing. No son byte-idénticas a las versiones actuales de Legal y varias son contratos, validadores o providers in-memory. Deben reconciliarse y conectarse antes de considerarlas transferencia completada.

### ¿Qué falta para que System asuma las responsabilidades universales?

Una autoridad única y durable; autenticación/resolución de identidad integrada; provisioning y administración de organización/workspace/membresías; consumer registry y entitlements persistentes; composición del AuthorizationEngine con esas fuentes; corrección del adapter para llevar identidad real; y pruebas end-to-end reproducibles. Legal debe permanecer dueño de sus expedientes, clientes, procesos, documentos y permisos profesionales.

**Dictamen:** System recibió parte de la **definición y cobertura técnica** de responsabilidades universales, pero **no está demostrado que haya recibido y cerrado toda la migración que le corresponde**. La transferencia funcional está **parcial y duplicada**, no completa. No se recomienda reconstruir de cero: primero reconciliar la autoridad y reutilizar las bases existentes; tampoco se recomienda borrar o modificar componentes Legal hasta que la integración canónica esté comprobada.
