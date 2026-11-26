# SYSTEM CORE FOUNDATION ARCHITECTURE DECISION

Estado: propuesta consolidada para aprobación arquitectónica  
Fecha: 2026-11-02  
Alcance: revisión de seis documentos base y decisión conceptual de Identity, Organization, Workspace, Membership, Tenant, License, Entitlement y ExecutionGrant. No implementa código.

## 1. Propósito y decisión ejecutiva

Este documento consolida y resuelve las decisiones conceptuales de los seis documentos base. La dirección común queda expresada así:

- System Core gobierna el ecosistema y expone un único System Entry/control plane para todos los consumers.
- AuthorizationEngine TypeScript en Core es la única autoridad decisora. El ExecutionGrant Issuer firma solo después de ALLOW.
- System Runtime verifica el grant, ejecuta y registra. No resuelve membresías, no evalúa licencias y no decide permisos.
- Runtime Bridge transporta el envelope firmado sin interpretarlo.
- Identity es global; Organization es el límite lógico de tenancy, aislamiento y licencia; Workspace pertenece a una Organization.
- Membership relaciona identidades con Organizations/Workspaces y asigna roles scoped. Roles no sustituyen capabilities, entitlements ni autorización por acción.
- Organization License habilita alcance comercial; Workspace Entitlements asignan parte de ese alcance; Consumer Capability declara lo que una app puede solicitar.
- Consumers son aplicaciones registradas globalmente, instaladas/asignadas en Workspaces; no son dueños de identidad, licencia o workspace.
- Tenant deja de ser una entidad de negocio paralela. Si infraestructura lo requiere, queda como referencia técnica de partición administrada por Core.
- System AI observa y ayuda por interfaces gobernadas por Core. No es otra autoridad ni accede directamente a stores de verticales.

Los principios de autoridad y límite Runtime ya estaban establecidos en los documentos base. Las cardinalidades específicas y la decisión definitiva Organization/Tenant aquí se presentan para aprobación final; no se afirma que estén implementadas o que la decisión nueva ya haya sido aprobada por el usuario.

## 2. Documentos base revisados

| Documento | Aporte conservado | Reconciliación necesaria |
|---|---|---|
| SYSTEM-CORE-AUTHORITY-MODEL.md | Core emite decisión/grant; Runtime verifica y ejecuta; licencia pertenece a cuenta/organización y puede acotarse a workspace. | La licencia por workspace se formaliza como entitlement subordinado, no como segundo titular comercial. |
| SYSTEM-CORE-GRANT-CONTRACT-DESIGN.md | Grant firmado, corto, versionado, ligado a request/principal/org/workspace/consumer/capability/action/license; verifier no reautoriza. | El contrato conceptual incluye license_reference pero no entitlement_reference(s) ni referencias de membership; el grant final debe cubrirlas. |
| SYSTEM-CORE-EXECUTION-PIPELINE-DESIGN.md | Pipeline y Composition Root propiedad de Core; Authorization TypeScript única; Bridge neutral; Python AuthorizationRuntime fuera de la ruta con grant. | Es diseño, no host implementado. La futura ruta debe ser una sola; no se permiten gateways por vertical. |
| SYSTEM-CORE-LICENSE-AND-ENTITLEMENT-MODEL.md | Organization License → Workspace Entitlement → Consumer Capability; asignación y revocación bajo Core. | LicensePlan actual está asociado a consumerId y es in-memory; no constituye el modelo comercial final. |
| SYSTEM-CORE-IDENTITY-ORGANIZATION-WORKSPACE-MODEL.md | Identity global con memberships; Organization titular de licencia/raíz lógica; Workspace subordinado; System AI accede vía Core. | Tenant técnico opcional y cardinalidades requieren resolución final. |
| SYSTEM-CORE-MULTI-TENANCY-AND-MEMBERSHIP-MODEL.md | Organization como raíz lógica; memberships many-to-many; Consumer Assignment por workspace; aislamiento y AI mediated by Core. | Consolida la recomendación, pero es propuesta de diseño hasta recibir aprobación final. |

### Conflictos resueltos en esta decisión

1. Tenant ligado a Identity: Context Engine contiene TenantUniversal con identityId. Esto es una estructura previa de referencia, no se conserva como semántica final. Tenant técnico no tiene membership, identidad propia ni autoridad.
2. License sin Entitlement en Grant: el grant base solo nombra license_reference. El grant final firmado incluye también entitlement_reference(s) y evidencia/versiones de membership que Core utilizó.
3. LicensePlan por consumer: se clasifica como modelo/prototipo consumer-scoped. No puede representar la licencia comercial de la organización. Registro/certificación de consumer es una elegibilidad de integración separada de la licencia de producto del cliente.
4. Organization y Workspace ownership: una identidad no tiene una sola organización fija; usa memberships. Un workspace pertenece a una sola organización en el modelo inicial. La instalación de consumer y el entitlement son relaciones explícitas.
5. Delegación: administradores de Organization pueden iniciar acciones administrativas limitadas, pero las mutaciones se realizan por APIs Core, bajo reglas Core y con auditoría. La delegación no transfiere autoridad global ni crea un gateway alternativo.

## 3. Decisiones de Identity

### Identidad global

Identity representa un principal global de System: persona, servicio/integración o agente no humano. El identificador interno estable se comparte cuando la misma persona utiliza más de una vertical. IDs locales de una vertical se mapean desde un issuer/subject verificado; no se convierten en identidad Core por igualdad de string.

### Autenticación y datos del Core

- Un proveedor de autenticación confiable acredita login, federación o credencial de workload.
- System Core valida issuer, subject, audiencia, vigencia y estado; luego resuelve el identity_reference interno.
- Core guarda el identificador estable, tipo/estado de principal, mapeo issuer-subject y metadatos mínimos necesarios para membresías y auditoría.
- Credenciales, contraseñas y secretos pertenecen al proveedor seguro de autenticación, no a Consumer Registry ni al grant.
- Identity no incluye organization_reference único, workspace, license o rol global como atributos que decidan el acceso.

Una solicitud sin prueba de autenticación o sin mapeo inequívoco falla cerrada.

## 4. Decisiones de Organization y aislamiento

Organization es la entidad cliente/legal/operativa, titular de la Organization License y raíz lógica de aislamiento de datos. System Core sigue siendo el dueño de la plataforma y la autoridad global. Una organización cliente no puede emitir grants ni administrar otra organización.

Se permite jerarquía padre-hija para grupos, filiales o entidades multinacionales. Cada entidad que necesite contrato, país/jurisdicción, administración o aislamiento independiente tiene su propio organization_reference; la herencia entre entidades nunca se asume.

Todo recurso operativo de una vertical se asocia como mínimo a organization_reference y, cuando sea trabajo de un workspace, a workspace_reference. Los controles se aplican en APIs, almacenamiento, búsquedas, eventos, cachés, exports y respuestas AI. Compartir Workspace no implica compartir datos entre consumers. Cross-consumer o cross-workspace requiere capability/policy explícita, propósito y decisión Core.

## 5. Decisiones de Workspace

Workspace es un ámbito operativo de una Organization que delimita contexto, miembros, consumers instalados, entitlements y datos. En el modelo inicial:

- Cada Workspace pertenece a exactamente una Organization.
- Una Organization contiene cero o más Workspaces.
- Un Workspace puede habilitar varios consumers; un consumer global puede asignarse a varios Workspaces, mediante una relación versionada y revocable.
- Un Workspace puede alojar trabajo de varias verticales si cada consumer/capability está autorizado; Workspace no es sinónimo de vertical.
- Una identidad solo accede a Workspaces con una WorkspaceMembership vigente o por una regla de herencia explícita aprobada por Core. La membresía organizacional sola no habilita acceso universal a todos los Workspaces.
- Entitlements del Workspace solo pueden reducir/distribuir el alcance licenciado por Organization; nunca ampliarlo.

## 6. Decisiones de Tenant

Decisión propuesta: Organization sustituye a Tenant como concepto lógico de cliente/tenancy y unidad de aislamiento/autorización. No se mantiene un Tenant de negocio paralelo.

Si almacenamiento o despliegue requieren particiones técnicas, Core mantiene un tenant_reference/partition_reference explícito. Cardinalidad inicial recomendada: una partición lógica primaria por Organization. Sharding, regiones o varias particiones físicas pueden ser uno-a-varios en el futuro, pero son implementación de infraestructura. No introducen otra membresía, licencia o autoridad; siempre se resuelven desde Organization en Core.

La referencia técnica no se acepta del request como autoridad y nunca reemplaza organization_reference firmado en ExecutionGrant. TenantUniversal con identityId queda como modelo heredado/no autoritativo hasta una eventual migración aprobada; este documento no lo modifica.

## 7. Decisiones de Membership y cardinalidades

### Cardinalidades

| Relación | Cardinalidad final propuesta |
|---|---|
| Identity ↔ Organization | Muchos a muchos mediante OrganizationMembership. |
| Organization → Workspace | Uno a muchos; cada Workspace tiene un padre Organization. |
| Identity → Membership | Una Identity puede tener muchas Memberships. |
| Identity ↔ Workspace | Muchos a muchos mediante WorkspaceMembership o política de herencia explícita, no por referencia aportada. |
| Workspace ↔ Consumer | Muchos a muchos mediante Workspace Consumer Assignment/Installation. |
| Consumer ↔ Capability | Muchos a muchos mediante declaración/catalogación versionada. |
| Organization → License | Una organización puede tener licencias/bundles bajo términos explícitos; Core resuelve precedencia y alcance sin combinar derechos ambiguamente. |
| License → Workspace Entitlement | Uno a muchos; cada Entitlement está subordinado a una licencia de organización y a un Workspace de esa organización. |

### Membership

OrganizationMembership y WorkspaceMembership representan relaciones de acceso con:

- identity_reference, organization_reference y opcionalmente workspace_reference según scope;
- estado: invited/pending, active, suspended, revoked o expired;
- valid_from/valid_until y revocación;
- roles asignados con scope;
- actor/provenance que creó o cambió la relación;
- timestamps y referencias de auditoría/versionado.

El administrador es una persona con un rol scoped, no una Identity Type ni un permiso global. Servicios y agentes AI también necesitan memberships/delegaciones explícitas, propietario responsable, alcance y expiración.

### Roles frente a capabilities

Roles habilitan funciones de administración o aportan atributos de política. No conceden una capability de producto directamente. Las capabilities disponibles resultan de catálogo + Organization License + Workspace Entitlement + Consumer Assignment. AuthorizationEngine decide si ese principal puede ejecutar la acción específica. Esta separación evita que un rol admin omita licencia, entitlement o aislamiento.

## 8. License Ownership y Entitlement Scope

- **Organization License:** pertenece a Organization, contiene vigencia, mercado/jurisdicción, módulos/productos y límites globales. Una fuente comercial puede originar eventos; el License Provider Core los valida y proyecta como estado autoritativo para ejecución.
- **Workspace Entitlement:** asigna a un Workspace una parte de las capabilities y cuotas ya incluidas en la licencia de su organización. Lleva license_reference, organization_reference, workspace_reference, capability/bundle refs, estado, vigencia y límites asignados.
- **Consumer Capability:** define qué puede solicitar una versión de una aplicación registrada. La definición no es licencia ni permiso efectivo.
- **Consumer Assignment:** habilita un consumer aprobado en un Workspace. No posee la licencia ni puede crear entitlements.
- **Core authorization:** después de esas comprobaciones, decide la acción de la Identity en ese scope.

Si se conserva un mecanismo de elegibilidad/certificación o licencia técnica del consumer, debe ser distinto de la licencia comercial Organization License. Ambos pueden ser precondiciones, pero una licencia consumer-scoped nunca reemplaza ni contradice el entitlement organizacional.

## 9. Autoridad única y ExecutionGrant Binding

### Autoridades

- **System Core:** resuelve identity, memberships, organization, workspace, license, entitlements, consumer assignment y capability; aplica policy; emite una única decisión; firma grant y registra auditoría.
- **AuthorizationEngine TypeScript:** autoridad de política dentro de Core, no una instancia privada de Universal Adapter. Su implementación actual es limitada y no está lista para emitir decisiones productivas sin evolución.
- **ExecutionGrant Issuer:** firma solo después de ALLOW y de auditar la decisión.
- **Runtime Bridge:** transporta el envelope intacto.
- **Runtime:** verifica criptográficamente issuer/audience/expiración/binding/replay, ejecuta y registra. No decide si la policy debió permitir.
- **Verticales:** solicitan capacidades y operan lógica propia; no crean identidad global, memberships, entitlements, grants ni gateways paralelos.
- **System AI:** observa y ayuda mediante Core; no es autoridad de escritura o permiso.

### Binding obligatorio del Grant

El grant firmado debe quedar ligado al request e incluir como mínimo:

- grant_id, request_id, contract_version, issuer, issued_by y audience;
- identity_reference;
- organization_reference y membership reference/version usada por Core;
- workspace_reference y workspace membership/assignment reference/version usada por Core;
- consumer_reference, versión y Workspace Consumer Assignment;
- capability_reference/version y action;
- license_reference y entitlement_reference(s) que cubren la capability;
- decision ALLOW, policy_version, issued_at, expires_at, key_id, algoritmo y firma;
- nonce/anti-replay y digest del request/payload.

Las referencias de membership prueban qué relaciones scoped sustentaron la decisión; Runtime valida el binding firmado, no carga memberships ni reautoriza. La vigencia del grant no supera la sesión, membership, licencia, entitlement o TTL Core más corto. El contrato actual que solo tiene license_reference/context_reference debe evolucionar antes de transportarlo.

## 10. Diagrama conceptual

Authentication Provider
        ↓ acredita issuer/subject
Identity global (Core)
        ↓ 1:N memberships; scope, roles, estado y vigencia
Membership
        ↓ N:1
Organization (raíz lógica de tenant; titular de licencia)
        ├── 1:N Workspaces
        ├── Organization License
        │       └── limita Workspace Entitlements
        └── Memberships/administración scoped

Workspace
        ├── Workspace Memberships
        ├── Workspace Consumer Assignments
        └── Workspace Entitlements
                   ↓ limitan capabilities solicitables
Consumer global (registro/version)
        ↓ declara
Capability + Action
        ↓ evaluación de licencia/entitlement/contexto
AuthorizationEngine TypeScript (decisión única Core)
        ↓ ALLOW
ExecutionGrant firmado (identity + membership + org + workspace
                         + consumer + capability/action
                         + license + entitlement + payload binding)
        ↓ transporte opaco
Runtime Bridge
        ↓
System Runtime (verifica → ejecuta → registra)

## 11. System AI y operación global del ecosistema

System AI accede a metadatos, estados y eventos normalizados publicados por Core: cambios en consumers, capabilities, memberships, organizations, workspaces, licenses, entitlements y estado de ejecución. Core filtra cada consulta por el principal y scope autorizado, minimiza PII y audita el acceso. Vistas globales requieren rol de plataforma explícito; el rol de asistente no otorga acceso transversal.

Para que Darwin gestione Punto Cero como un sistema y no proyecto por proyecto, la arquitectura propone un único control plane de Core y una consola/asistente que consolide estado, cambios y dependencias de los consumers. La gestión usa APIs centrales para onboarding, asignación y revisión; no requiere gateways independientes por vertical ni credenciales directas a cada base de datos.

Legal, Medical, Business y One siguen como consumers independientes con modelos/datos de dominio propios. System Core comparte gobierno, identidad, memberships, workspaces, licenses, capabilities, grants y observabilidad, no la lógica vertical. Un agente de System AI que inicia una acción es una identidad no humana/delegada y pasa por el mismo membership, AuthorizationEngine y ExecutionGrant.

## 12. Implementation Readiness

### READY — principios establecidos en documentos base

- System Core es autoridad global y las verticales consumen.
- Authorization es única en Core; TypeScript es la autoridad decisora de diseño.
- Runtime solo verifica grant, ejecuta y registra.
- Runtime Bridge es transporte neutral.
- ExecutionGrant es la frontera firmada entre decisión y ejecución.
- System AI observa/asiste; no sustituye a Core.

### Decisiones listas para aprobación final

- Identity global con memberships many-to-many.
- Organization como raíz lógica de aislamiento y titular de licencia.
- Tenant únicamente técnico; sin entidad de negocio paralela.
- Workspace pertenece a una Organization; consumers se habilitan por asignaciones explícitas.
- Memberships tienen roles, estados, vencimiento y scope; roles no sustituyen entitlements/capabilities.
- Organization License → Workspace Entitlement → Consumer Capability.
- ExecutionGrant firma también referencias de entitlement y de las memberships/assignments que sustentan el permiso.

### BLOCKED — requisitos de implementación ausentes

- Identity Provider/authenticator real y mapeo issuer-subject.
- Organization, membership y Workspace Providers persistentes; definición de onboarding, administradores y revocación.
- Decisión de tenancy física, aunque Organization ya es la raíz lógica propuesta.
- License Provider, Entitlement Provider y política de cuotas/revocación.
- Consumer Assignment persistente por Workspace y catálogo/versionado de capabilities.
- Evolución de AuthorizationEngine TypeScript para consumir evidencia real y resolver policy completa.
- Contrato ExecutionGrant actualizado, signer/keys, Runtime verifier, replay/idempotencia y audit end-to-end.
- Retirar AuthorizationRuntime Python decisor de la ruta que procese grants.
- Composition Root/System Entry único; no gateway por consumer o vertical.

### NEXT — orden tras aprobación

1. Aprobar y registrar cardinalidades, scopes y tenant mapping técnico.
2. Seleccionar proveedor de autenticación y definir lifecycle de Identity.
3. Implementar Organization Provider y Organization Membership con onboarding/roles scoped.
4. Implementar Workspace Provider, Workspace Membership, aislamiento y tenant partition mapping.
5. Conectar Organization License y Workspace Entitlement; añadir Consumer Assignment/capability catalog.
6. Integrar resoluciones en el Core Pipeline y la única decisión Authorization TypeScript.
7. Versionar y emitir ExecutionGrant con todos los bindings, incluidas membership y entitlement; integrar verifier Runtime.
8. Habilitar vistas/eventos System AI con scopes y auditoría.
9. Validar con pruebas E2E de autorización, aislamiento, revocación y ejecución antes de cualquier certificación.

## 13. Riesgos residuales

- TenantUniversal actual está atado a identityId y no representa la decisión de tenancy propuesta.
- DefaultResolver crea refs default/active; usarlo en ejecución real falsificaría evidencia.
- LicensePlan consumer-scoped puede confundirse con licencia de cliente si no se retira o limita a elegibilidad técnica.
- Sin memberships/versiones ligadas al grant, revocaciones concurrentes pueden quedar mal atribuidas.
- Un control plane global para Darwin/System AI debe proporcionar visibilidad operativa, no acceso irrestricto al contenido de todos los tenants.
- Providers y stores futuros deben compartir enforcement de scope en cada interfaz; middleware solamente no basta si hay caminos directos alternativos.
- No existe actualmente un pipeline productivo que materialice estas decisiones, por lo que READY describe principios de diseño, no capacidad de producción.

## 14. Límites de esta entrega

Se revisaron los seis documentos base y la estructura/modelos existentes para su coherencia conceptual. No se implementó código, providers, gateways, migraciones ni tests. No se modificaron paquetes, verticales, System AI o certificaciones. No se hicieron commits ni pushes.

La decisión propuesta queda lista para aprobación arquitectónica. La implementación debe esperar esa aprobación y la selección de fuentes reales para Identity y provisioning.
