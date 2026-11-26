# SYSTEM CORE MULTI-TENANCY AND MEMBERSHIP MODEL

Fecha de auditoría: 2026-11-02  
Alcance: estructura del repositorio y modelos relacionados en packages/contracts, packages/context-engine, packages/consumer-registry, packages/runtime-contracts, packages/system-runtime y packages/universal-adapter; revisión de la existencia de módulos de primer nivel relacionados.  
Tipo de entrega: auditoría y diseño arquitectónico; no implementa código.

## 1. Resumen ejecutivo

La estructura actual contiene modelos conceptuales de Identity, Organization, Tenant y Workspace en Context Engine, referencias equivalentes en Runtime Contracts y módulos Python de Identity/Context. No se encontró una fuente real conectada de autenticación, organización, tenant o workspace, ni un registro de Membership. Los registros Python y Consumer Registry son en memoria. DefaultResolver devuelve referencias hardcodeadas como default/active. Las referencias presentes no garantizan autenticación, pertenencia ni aislamiento.

### Recomendación central

- **Organization debe ser la raíz lógica de aislamiento y el titular de licencia.** System Core, no la organización cliente, conserva la autoridad global.
- **Tenant no debe ser una segunda entidad de negocio ni otra autoridad.** En el modelo lógico, Organization reemplaza esa función. Se conserva tenant_reference solo si la infraestructura necesita una clave técnica de partición; Core mantiene el mapeo explícito, inicialmente uno a uno con Organization.
- **Identity se vincula a organizaciones y workspaces mediante memberships.** No se fija una sola organización dentro de la identidad.
- **Workspace pertenece a una única Organization en el modelo inicial.** Es scope de contexto, acceso y datos.
- **Consumer se registra globalmente y se asigna a workspaces mediante una relación explícita.** Una declaración de capability no es autorización.
- **Membership concede roles y scope administrativo/de acceso; license y entitlement habilitan producto/capabilities.** Son controles relacionados pero distintos.
- **AuthorizationEngine TypeScript en Core decide una vez.** Runtime verifica ExecutionGrant y ejecuta; Bridge solo transporta.
- **System AI accede a metadatos y eventos mediante Core con scopes limitados.** No accede directamente a datos de verticales ni atraviesa aislamiento.

Esta propuesta permite un control plane de System Core común para Legal, Medical, Business, One y futuras verticales, preservando sus modelos y datos operativos independientes. No requiere tocar verticales.

## 2. Auditoría de estructura y estado actual

Leyenda: ✅ existe como concepto/pieza en su alcance; 🟡 parcial, estructural, en memoria o sin integración real; ❌ no encontrado como función operativa.

| Área | Estado | Hallazgo |
|---|---:|---|
| Estructura de primer nivel | 🟡 | Existen directorios de primer nivel llamados identity, organization, tenant, workspace y authentication, pero no contienen archivos fuente. Los modelos relacionados encontrados están bajo packages/context-engine y packages/system-runtime. |
| Identity | 🟡 | Context Engine define IdentityUniversal y ContextIdentity con id, tipo, estado, source y timestamps. Los comentarios declaran reference-only, sin persistencia ni autenticación. No hay Identity Provider conectado. |
| Authentication | ❌ | No se encontró fuente autenticadora conectada a estos modelos para verificar login, token, issuer, sesión o credenciales de workload. |
| Tenant | 🟡 | TenantUniversal existe en Context Engine, pero es reference-only, tiene tenantId, tipo, estado e identityId y carece de persistencia/autenticación. Vincular tenant a identity no modela una frontera organizacional ni memberships. |
| Organization | 🟡 | OrganizationContext contiene organizationId, name y status. No es Organization Registry ni incluye relación verificada con Identity, Workspace, License o membresías. |
| Workspace | 🟡 | WorkspaceContext tiene workspaceId, organizationId, type y status. No se encontró provisioning, provider, membresías ni aislamiento de datos conectado. |
| Membership | ❌ | No se encontró un registro o relación de membresía Identity–Organization o Identity–Workspace con roles, estado, alcance, vigencia y revocación. |
| Context Resolver | 🟡 | Context Engine declara un resolver abstracto. DefaultResolver devuelve identity, organization, workspace y license con id default y estado active; no debe utilizarse como fuente real o evidencia de acceso. |
| SystemContext | 🟡 | UniversalContext compone identity, organization, workspace, tenant, license, environment, consumer, vertical y capabilities. Requerir que los valores estén presentes no prueba su autenticidad ni sus relaciones. |
| Consumer Registry | 🟡 | ConsumerUniversal declara consumerId/type/status/version/capabilities; DefaultConsumerRegistry es in-memory. No hay propiedad por organización, Workspace Consumer Assignment o relación con membership. |
| Runtime Contracts | 🟡 | RuntimeIdentity y RuntimeContext transportan referencias string; RuntimeContext contiene tenant/workspace/organization. RuntimeRequest contiene identity_reference y consumer_id. No existe Membership ni prueba vinculada que demuestre las relaciones. |
| System Runtime | 🟡 | IdentityRuntime y ConsumerRegistry Python tienen registros in-memory vacíos por defecto. ContextRuntime compone determinaciones previas; la trayectoria no resuelve relaciones reales de organización/workspace. CoreRuntime también contiene AuthorizationRuntime Python, lo que debe alinearse con la autoridad TypeScript aprobada. |
| Universal Adapter | 🟡 | Contiene validaciones/resolvers de referencia y contexto de consumidor, incluido material sandbox/federado. Una referencia no vacía puede superar validación local; no demuestra identidad autenticada ni relación organization/workspace. El mapper asigna consumerId a identity_reference. |

### Propiedad de recursos observada

Los módulos revisados no determinan ownership multi-tenant operativo:

- **Sistema global:** la arquitectura aprobada asigna el gobierno a System Core; no hay entidad de negocio que represente un dueño global dentro de estos modelos.
- **Organization/Tenant/Workspace:** existen como referencias o estructuras de contexto, sin provider y sin relaciones persistentes.
- **Consumers:** aparecen como registros globales in-memory, sin pertenencia a una Organization o instalación por Workspace.
- **Capabilities:** son declaraciones por consumer o referencias de catálogo; no implican instalación, licencia ni entitlement.
- **Licenses:** el LicensePlan auditado está asociado a consumerId; no existe ownership de licencia por Organization en el modelo operativo encontrado.
- **Identities:** no hay proveedor que asocie de forma verificable una persona/agente a una organización.

## 3. Diferencia conceptual: Identity, Organization, Tenant y Workspace

| Concepto | Qué representa | Qué no representa |
|---|---|---|
| Identity | Principal autenticado que origina una solicitud: persona, servicio o agente. | Una organización, una aplicación consumer o un rol por sí solo. |
| Organization | Cliente/entidad operativa, titular de licencia y raíz lógica de aislamiento. | El propietario global del ecosistema Punto Cero. |
| Tenant | En esta propuesta, clave técnica de partición o aislamiento de infraestructura asociada por Core a Organization. | Una segunda entidad comercial, membresía, licencia o autoridad paralela. |
| Workspace | Ámbito operativo dentro de Organization que delimita contexto, memberships, consumers habilitados, entitlements y datos. | Un usuario, una licencia o una vertical obligatoria. |

### Decisión propuesta sobre Tenant

Organization reemplaza a Tenant como frontera lógica de dominio y autorización. Si un datastore o infraestructura requiere un Tenant ID, Core mantiene tenant_reference como mapeo técnico explícito administrado; ese valor nunca decide pertenencia ni autorización. El primer modelo usa Organization↔Tenant técnico 1:1. Sharding, regiones o múltiples particiones por organización podrán mapear Organization a varias particiones técnicas más adelante sin introducir una segunda membership o policy. Organization se mantiene como referencia de autoridad lógica única.

## 4. Cardinalidades propuestas

| Relación | Cardinalidad recomendada | Regla |
|---|---|---|
| Identity → Organization | Muchos a muchos por OrganizationMembership. | Una identity global puede pertenecer a varias organizaciones; cada organización tiene múltiples miembros. |
| Organization → Workspace | Uno a muchos. | Cada Workspace pertenece a exactamente una Organization en el modelo inicial. |
| Identity → Memberships | Uno a muchos. | Cada membership define una relación concreta, scope, estado y vigencia. |
| Membership → Roles | Muchos a muchos mediante asignaciones gobernadas. | Los roles se limitan al scope de organización/workspace; no son atributos globales de identidad. |
| Identity → Workspace | Muchos a muchos vía WorkspaceMembership o regla de herencia explícita. | La pertenencia organizacional no otorga automáticamente acceso a todos los workspaces salvo política aprobada y visible. |
| Workspace → Consumers | Muchos a muchos por Workspace Consumer Assignment/Installation. | Un consumer global puede instalarse en varios workspaces; un workspace puede habilitar varios consumers. |
| Consumer → Capability | Muchos a muchos por declaración/version del consumer. | Declarar una capability no la habilita ni concede permiso. |
| Workspace → Capability | Muchos a muchos mediante Workspace Entitlement. | Solo puede asignarse capacidad cubierta por License de Organization. |
| Organization → License | Una o varias licencias/bundles con alcance explícito. | El Core resuelve términos, vigencia, país/vertical y límites sin combinar permisos ambiguamente. |
| Organization License → Workspace Entitlement | Uno a muchos. | Entitlements particionan el alcance y límites licenciados; nunca los amplían. |

Memberships contienen asignaciones de roles y scope de acceso. No conviene asignar capabilities de producto directamente a una membership. Los roles alimentan la evaluación de acciones administrativas/políticas; capabilities se habilitan por catálogo + licencia + entitlement y se evalúan para una solicitud concreta.

## 5. Modelo de acceso

Identity  
↓ membership vigente  
Organization  
↓ membership/contexto validado  
Workspace  
↓ consumer assignment activo  
Consumer  
↓ capability declarada, catalogada y licenciada  
AuthorizationEngine TypeScript  
↓ decisión ALLOW única  
ExecutionGrant  
↓ verificación técnica  
Runtime

Cada relación responde una pregunta distinta:

- **Identity–Membership:** ¿quién actúa y bajo qué afiliación vigente?
- **Membership–Organization:** ¿en qué organización puede actuar y qué tareas administrativas tiene?
- **Organization–Workspace:** ¿a qué tenant lógico pertenecen los datos y límites?
- **Identity–Workspace:** ¿puede el principal entrar a este scope operativo?
- **Workspace–Consumer:** ¿está instalada/habilitada esta aplicación en este workspace?
- **Consumer–Capability:** ¿qué puede solicitar esta versión de la aplicación?
- **License–Entitlement–Capability:** ¿está contratado y asignado este producto/capability?
- **AuthorizationEngine:** ¿se permite esta acción específica para este principal en este contexto?
- **ExecutionGrant:** ¿qué ejecución concreta autorizó Core y puede verificar Runtime?

Conocer o adivinar identity_reference, organization_reference, workspace_reference o consumer_reference nunca basta para avanzar.

## 6. Aislamiento de datos

### Organización

Pertenecen a Organization: licencia y contrato comercial; límites globales; administración de la organización; miembros y políticas de pertenencia; inventario de workspaces; preferencias/metadata organizacional; agregados explícitamente compartidos entre sus workspaces.

### Workspace

Pertenecen a Workspace: datos operativos y contexto de trabajo; memberships locales o excepciones; instalación/version del consumer; entitlements y cuotas asignadas; configuración de entorno y eventos con scope de ese workspace.

### Separación entre consumers

Legal, Medical, Business, One y otras verticales son consumers independientes. Core mantiene identidad, organization, workspace, instalación, capabilities, grants y auditoría comunes; no fusiona sus modelos de dominio. Un consumer no lee datos de otro por compartir Workspace. El acceso cruzado requiere una capability/policy explícita, purpose y autorización Core; los conectores transmiten solo el subconjunto autorizado. Los stores, índices, eventos, cachés, exportaciones y respuestas de IA deben conservar organization_reference y workspace_reference como scope y aplicar controles en lectura y escritura.

Las extensiones de datos de cada vertical permanecen en sus propios módulos. No se comparten tablas ni se permiten joins cross-consumer implícitos desde System AI.

## 7. Gobernanza

- **Crear organizaciones:** System Core onboarding/Organization Provider, después de verificar origen y un principal inicial. El primer owner es una OrganizationMembership explícita. La identidad que crea no gana privilegios globales.
- **Administrar workspaces:** administradores de organización pueden solicitar crearlos o configurarlos mediante APIs Core, dentro de límites/licencia. Core valida parent organization, quotas, estado y auditoría.
- **Asignar consumers:** Core registra/revisa consumers globales. Un administrador delegado solicita instalar una versión aprobada en un Workspace; Core crea/revoca el assignment y valida licencia/entitlements.
- **Definir capabilities:** una vertical puede declarar capabilities de su producto/version. System Core gobierna catálogo, namespace, estado y compatibilidad; el consumer no activa licencias ni emite permisos.
- **Asignar entitlements:** Workspace Entitlement Provider del Core asigna capacidades cubiertas por Organization License. Admins delegados pueden operar dentro de permisos acotados; la decisión y registro siguen siendo Core.
- **Roles y memberships:** Core define el catálogo de roles global y sus scopes. Organización administra usuarios locales solo mediante endpoints Core y roles permitidos; Workspace administra roles locales limitados. Revocaciones son inmediatas para nuevos grants.
- **Emitir autorización/grant:** solo AuthorizationEngine TypeScript toma decisión y ExecutionGrant Issuer de Core firma tras ALLOW. Runtime valida grant y ejecuta; no autoriza.
- **System AI:** puede leer estado/resúmenes mediante Core con acceso auditado; propuestas de modificación pasan por comandos Core, aprobación requerida y policy.

## 8. Integración con Execution Pipeline y ExecutionGrant

### Evidencia que debe llegar al Core

Antes de emitir grant Core debe haber resuelto y verificado:

- identity_reference y evidencia de issuer/session; identity type y estado;
- organization_reference, membership_reference y rol/scope aplicable;
- tenant technical reference si aplica, obtenida del mapeo Core y no del request confiado;
- workspace_reference, su organization_reference padre, estado y membership/acceso del principal;
- consumer_reference, estado, versión e instalación/assignment activa en ese Workspace;
- capability canónica, versión, acción y consumer declaration;
- license_reference, entitlement_reference(s), vigencia, ámbito y cuota/reserva;
- policy_version y resultado ALLOW de AuthorizationEngine TypeScript;
- request_id, digest del contenido a ejecutar, audience Runtime, issued_at, expires_at, key_id y firma.

ExecutionGrant debe vincular esos claims sin permitir que el Bridge o Runtime cambien su significado. La expiración no supera la menor vigencia entre sesión, membership, licencia, entitlement y TTL máximo de Core. No se emite grant ante evidencia incompleta, ambigua o stale no verificable.

### Integración de etapas

1. System Entry autentica el request y crea correlación.
2. Identity Provider verifica principal global.
3. Core resuelve OrganizationMembership y WorkspaceMembership/assignment.
4. Organization/Workspace Providers validan estado, parentage y tenant mapping.
5. License Provider y Entitlement Provider validan contratación, alcance y límites.
6. Consumer Registry e Capability Catalog confirman registro, instalación y capability/version.
7. AuthorizationEngine TypeScript emite la única decisión de política.
8. Core registra la decisión y firma ExecutionGrant.
9. Runtime Bridge transporta envelope neutral.
10. Runtime verifica firma, expiración, audiencia, bindings y replay; ejecuta y registra resultado.

Una falla en cualquier resolución produce DENY/no grant. Runtime puede rechazar grant inválido por integridad o vigencia, pero no recalcula el permiso.

## 9. Integración con System AI y control unificado

System AI debe recibir contexto global del ecosistema por medio de vistas y eventos gobernados por Core:

- metadatos de verticales, consumers, capabilities, releases y certificaciones;
- cambios de memberships, organizaciones, workspaces, licenses y entitlements que el scope del caller permita observar;
- eventos normalizados con actor, recurso, cambio, timestamp, request_id y estado, filtrados por tenant;
- agregados cross-organization únicamente para roles de plataforma autorizados y con minimización/anonimización según el propósito.

Para que Darwin pueda gobernar Punto Cero como un sistema y no entrar proyecto por proyecto, la propuesta es un control plane común de Core con un panel/asistente que consolide salud, cambios, dependencias, permisos y estado operativo de consumers autorizados. Las acciones administrativas se emiten a APIs Core centralizadas; no requieren credenciales directas a cada vertical. Esto unifica gobierno y observabilidad, no los datos internos de negocio ni la operación autónoma de cada consumer.

System AI no accede a bases de cada vertical, no infiere permisos por conocimiento del ecosistema y no puede hacer cambios directos. Si un agente AI inicia una acción, se registra como principal no humano con delegación, scope y expiración; pasa por los mismos memberships, AuthorizationEngine y grant. Las respuestas del asistente omiten datos de otros tenants/workspaces salvo autorización explícita.

## 10. Riesgos

| Riesgo | Impacto | Tratamiento propuesto |
|---|---|---|
| Doble autoridad TS/Python | Decisiones contradictorias sobre la misma solicitud. | TS Core decide una vez; Runtime verifica firma/bindings y ejecuta sin AuthorizationRuntime decisor para grants. |
| Providers reales ausentes | Referencias estructurales pueden aceptarse como identidad/pertenencia. | Integrar fuentes de autenticación y providers persistentes antes de emitir grants reales. |
| Defaults activos en DefaultResolver | Identidad/organization/workspace/licencia falsos pueden parecer válidos. | No usar DefaultResolver en pipeline; fallar cerrado si no hay fuente real. |
| Tenant y Organization duplicados | Mappings inconsistentes y bypass de aislamiento. | Organization como raíz lógica; tenant solo como partición técnica Core-managed. |
| Aislamiento incompleto | Fuga entre organizaciones/workspaces o consumers. | Scope obligatorio en data access, eventos, caches, exports y APIs; pruebas futuras de aislamiento. |
| Memberships cacheadas | Acceso vigente tras revocación. | Versionar membership, invalidar cachés y resolver estado al crear grant. |
| Roles tratados como capabilities | Privilegios administrativos convertidos en permiso de producto. | Separar roles, entitlements, capability y acción de autorización. |
| Organization grande/multinacional | Un solo tenant/plan puede no representar entidades legales/regiones. | Jerarquía y referencias de partición explícitas; evitar autoridad paralela. |
| Control plane AI global | Sobreexposición de información sensible o acciones automáticas. | Scopes de lectura/escritura, delegación, propósito, auditoría y confirmación para acciones de impacto. |
| Consumer instalado implícitamente | Una app podría acceder desde cualquier workspace. | Workspace Consumer Assignment explícito y revocable. |

## 11. Decisiones propuestas y bloqueadores

### Decisiones propuestas

1. Organization es la frontera lógica de tenant, aislamiento y licencia.
2. Tenant no es entidad de negocio paralela; puede persistir como partition reference técnico administrado por Core.
3. Identity global tiene relaciones many-to-many con Organizations y Workspaces mediante memberships explícitas.
4. Workspace pertenece a una Organization; la pertenencia de usuario a Organization no abre automáticamente todos los workspaces sin una política de herencia explícita.
5. Consumer es un registro global; Workspace Consumer Assignment habilita una versión dentro del workspace.
6. Membership roles alimentan policy administrativa/acceso. Product capabilities se habilitan por Organization License + Workspace Entitlement + catálogo; no se asignan directamente a la persona como sustituto de esos controles.
7. System Core administra onboarding, providers, mappings, memberships, entitlements, decisiones y grants. Delegación administrativa se ejecuta por APIs Core con scope limitado y auditoría.
8. AuthorizationEngine TypeScript sigue siendo la única autoridad decisora; Runtime valida grant y ejecuta.

### Bloqueadores encontrados

- Directorios raíz identity/organization/tenant/workspace/authentication están vacíos; no son providers implementados.
- IdentityUniversal, TenantUniversal, OrganizationContext y WorkspaceContext son referencias/factories sin persistencia ni autenticación.
- DefaultResolver entrega datos default/active y no es apto como evidencia real.
- No hay Membership Provider, Organization Provider, Workspace Provider, tenant mapping ni aislamiento operativo.
- Consumer Registry/Identity Runtime son in-memory y no expresan asignación consumer-workspace.
- LicensePlan sigue ligado a consumer; no hay licencia organizacional ni entitlements reales.
- No existe ExecutionGrant integrado en contratos; System Runtime aún contiene autorización Python que contradice el límite aprobado si se usa como decisor.

## 12. Roadmap recomendado

1. Aprobar este modelo, cardinalidades y decisión Organization/Tenant.
2. Seleccionar fuente de autenticación/Identity Provider y definir lifecycle/recuperación de identidad.
3. Crear Organization Provider, onboarding y Organization Membership Provider.
4. Crear Workspace Provider, Workspace Membership y mapeo tenant técnico; aplicar aislamiento.
5. Integrar Organization License, Workspace Entitlement y Consumer Assignment.
6. Integrar resoluciones al pipeline Core y AuthorizationEngine TypeScript como autoridad única.
7. Formalizar ExecutionGrant con memberships y scopes; conectar Runtime verifier y ejecución.
8. Exponer a System AI vistas/eventos scoped y comandos mediados por Core.
9. Validar con pruebas E2E de aislamiento, revocación, delegación y grant antes de certificar.

El siguiente paso es aprobar las decisiones de Organization como tenant lógico, tenant técnico opcional, memberships multi-organización y asignación de consumers por workspace; después elegir los providers reales de identidad y organización.

Esta entrega es documentación solamente. No modifica código, paquetes, consumidores ni certificaciones; no incluye commits ni pushes. La implementación queda pendiente de aprobación.
