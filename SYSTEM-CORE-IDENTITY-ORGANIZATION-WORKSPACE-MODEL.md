# SYSTEM CORE IDENTITY, ORGANIZATION AND WORKSPACE MODEL

Fecha de auditoría: 2026-11-02  
Alcance: packages/contracts, packages/consumer-registry, packages/runtime-contracts, packages/system-runtime y packages/universal-adapter.  
Tipo de entrega: auditoría y diseño conceptual; no implementa código.

## 1. Resumen ejecutivo

La auditoría encontró referencias y modelos parciales de identidad, organización y workspace, pero no una fuente real de identidad ni provisioning operativo de organizaciones/workspaces. Identity Runtime de Python mantiene un registro en memoria de referencias y afirma que una referencia registrada está habilitada; no autentica a una persona o agente. Los contratos Runtime llevan referencias de identity, organization, tenant y workspace, pero no prueban la relación entre ellas. Los contratos asociados a One en Universal Adapter son mapeos, sandbox y verificaciones de campos, no un proveedor global.

Se propone que System Core gobierne estos registros y relaciones:

- Identity representa un principal autenticado: persona o identidad no humana de servicio/agente.
- Organization representa al cliente o entidad operativa y raíz de su tenant de datos; no es propietaria global del ecosistema Punto Cero.
- Workspace es un ámbito operativo perteneciente a una organización en el modelo inicial.
- Las relaciones de identidad se expresan mediante membresías, no mediante un organization_reference único y fijo en Identity.
- Consumers son aplicaciones registradas globalmente; una asignación explícita habilita su uso en un workspace. No son hijos intrínsecos de una organización.
- Licencia y entitlement siguen bajo la autoridad de System Core. AuthorizationEngine TypeScript toma la decisión final; ExecutionGrant lleva al Runtime una autorización acotada.

Todas las etapas fallan cerradas. System AI consulta datos mediante APIs y eventos limitados por Core y solicita cambios por el mismo gobierno; no accede directamente a registros ni cruza workspaces por su cuenta.

## 2. Auditoría del estado actual

Leyenda: ✅ existe como pieza utilizable en su alcance; 🟡 parcial, conceptual, en memoria, sandbox o no integrado; ❌ no encontrado como capacidad operativa en los paquetes auditados.

| Dominio | Estado | Hallazgo |
|---|---:|---|
| Modelo Identity global | 🟡 | packages/contracts/types/identity.ts enumera conceptos de usuario, organización, workspace y licencia, pero contiene marcadores como %type% y %status%; ConsumerIdentity describe la identidad de la aplicación consumer, no un usuario final autenticado. |
| Identity Provider / autenticación | ❌ | No se encontró conexión a login, federación real, sesión autenticada ni fuente persistente de usuarios. |
| Identity Runtime | 🟡 | system-runtime tiene IdentityReference, IdentityAffirmation e IdentityRuntime. El registro nace vacío y afirma una referencia registrada/habilitada después de Consumer Registry; no prueba quién controla esa referencia ni autentica. |
| Resolver de identidad en Adapter | 🟡 | Universal Adapter contiene ConsumerIdentityResolver y contratos de federación/mapeo para One. El resolver comprueba referencia no vacía, opcionalmente existencia del consumer y presencia de contexto; puede devolver granted sin consultar un Identity Provider. OneIdentitySandboxAdapter acepta como compatible cualquier referencia no vacía. Son piezas específicas/sandbox, no autoridad global. |
| Referencias Runtime | 🟡 | RuntimeIdentity exige identity_reference, estado y verified; RuntimeRequest tiene identity_reference; no hay token/prueba de autenticación ni membership enlazada. AdapterRuntimeMapper asigna consumerId a identity_reference, lo que identifica una app, no al usuario o agente que actúa. |
| Modelo Organization | 🟡 | Hay campos organizationId/organization en Context y un concepto Organization en el archivo de identidad. No se encontró Organization Registry/Provider conectado, lifecycle operativo ni relación identity-organization. |
| Tenant | 🟡 | RuntimeContext incluye tenant como string. No se encontró Tenant Manager ni una regla que defina si tenant es igual a organization, su partición o su relación. |
| Membership identidad-organización | ❌ | No se encontró relación persistente que pruebe que una identidad pertenece a una organización, con estado, rol, fechas y revocación. |
| Modelo Workspace | 🟡 | contracts expone id, name, type (development/production/staging/testing) y active; RuntimeContext y One contienen referencias string. No se encontró un workspace con organization_reference ni provisioning conectado. |
| Membership identidad-workspace | ❌ | No se encontró asociación gobernada entre principal y workspace ni reglas de herencia de membership desde organización. |
| Aislamiento de workspace | ❌ | Hay referencias y validación de presencia, pero no se encontró partición de datos o política Core que imponga aislamiento por organización/workspace en todos los accesos. |
| Consumer Registry | 🟡 | Consumer Registry TypeScript y Python guardan consumers en memoria. No enlazan consumidor con organización/workspace propietario. Bootstrap Business es declarativo. |
| Capabilities y licencias | 🟡 | Capabilities se declaran por consumer; LicensePlan actual se asocia a consumerId. No se encontró Organization License, Workspace Entitlement ni vinculación gobernada identity→organization→workspace→consumer. |
| Orquestación Python | 🟡 | CoreRuntime encadena Gateway, Consumer Registry, Identity, Context, Authorization y Capability con registros en memoria vacíos por defecto. No incluye provider de organización/workspace ni licencia/entitlement; también contiene AuthorizationRuntime, que debe quedar fuera de la autoridad decisora según la arquitectura aprobada. |

### Quién es dueño hoy de cada entidad

No existe en los paquetes auditados una propiedad organizacional operativa que responda quién posee cada recurso:

- **Sistema/Ecosistema Punto Cero:** la arquitectura asigna gobierno global a System Core; no se encontró un registro de propietario global.
- **Licencias:** LicensePlan se asigna actualmente a consumerId, no a una organización.
- **Consumers:** Consumer Registry los registra globalmente en memoria, sin owner organization o workspace explícito.
- **Workspaces:** los contratos los describen, pero no tienen propietario ni provider conectados.
- **Capabilities:** ConsumerUniversal declara capabilities por app; Capability Registry Python guarda referencias/versiones gobernadas, sin relación organizacional o entitlement.
- **Usuarios/identidades:** no se encontró fuente real ni asociación a una organización.

Las referencias existentes no deben usarse como evidencia de propiedad, autenticación o aislamiento.

## 3. Identity Model propuesto

### Responsabilidad y tipos de principal

Identity es el principal que origina o representa una acción sobre System. Core resuelve una identidad interna estable desde una prueba de autenticación o federación verificada. Un string enviado en un request es una referencia solicitada hasta que Core la valida.

- **Persona:** usuario humano con identidad global Core, asociada a una o varias membresías de organización.
- **Profesional independiente:** sigue siendo una persona; una organización profesional/individual representa su ámbito comercial.
- **Administrador:** no es un tipo de identidad separado. Es una persona con rol/membership administrativa explícita, limitada a organización/workspace y revocable.
- **Servicio o integración:** principal no humano con credencial de servicio, propietario responsable, propósito y scopes limitados.
- **Agente de System AI:** principal no humano vinculado a System AI o al usuario/organización que delega la tarea; cada acción conserva actor, delegante, propósito, alcance y grant.

### Atributos y resolución

Identity necesita una referencia global inmutable, tipo de principal, estado, proveedor y subject de autenticación, fechas y metadatos mínimos. No almacena contraseñas; las credenciales quedan bajo el proveedor de autenticación. Organization no debe ser un único atributo obligatorio de Identity; esa relación se resuelve con memberships.

1. Una frontera autenticada recibe sesión, token o credencial de workload de un issuer configurado.
2. Identity Provider valida autenticidad, audiencia, vigencia y estado del principal.
3. System Core mapea issuer+subject verificados a identity_reference global.
4. Core carga la membership de la organización solicitada y luego el acceso/rol del workspace.
5. Si issuer, subject, identidad o relación no se pueden resolver, la etapa termina en DENY.

Identity Runtime Python solo verifica una referencia contra su registro interno; no sustituye esos pasos.

## 4. Organization Model propuesto

Organization representa el límite legal/operativo de un cliente, empresa o entidad independiente. Es el titular de la licencia organizacional y contiene workspaces. System Core conserva la autoridad de plataforma; una organización cliente no puede emitir grants globales ni administrar otras organizaciones.

Atributos conceptuales: organization_reference estable, nombre legal y display name, estado, tipo, país/jurisdicción cuando aplique, organización padre opcional para grupos, timestamps y referencias de gobierno. La licencia es una relación a Organization License, no un string libre. Los datos comerciales deben tener fuente y vigencia verificables.

La relación Identity–Organization es muchos-a-muchos: una persona puede pertenecer a varias organizaciones y cada organización puede tener varios usuarios, servicios/agentes y administradores. Cada membership tiene estado, roles/asignaciones, fechas, origen y auditoría. Revocar una membership no elimina la identidad ni sus otras membresías.

El grupo multinacional puede representarse con organización padre y organizaciones legales/operativas hijas si jurisdicciones, contratos o límites difieren. No compartir licencias o datos entre entidades por similitud de nombre.

### Tenant y organización

No tratar organization y tenant como sinónimos implícitos. Propuesta inicial: Organization es la raíz lógica de aislamiento del cliente; tenant es el identificador técnico de partición asociado a esa organización. Si la infraestructura requiere otra cardinalidad, debe declararse en el modelo y contrato, no inferirse desde un string. Toda petición debe resolver y comprobar ambos valores cuando estén presentes.

## 5. Workspace Model propuesto

Workspace es un ámbito operativo dentro de una organización para aislar contexto, miembros, consumers habilitados, entitlements y datos. No sustituye a la organización ni a la identidad. No debe asociarse obligatoriamente a una vertical: la autorización de cada capability se decide por entitlement y Core.

Atributos conceptuales: workspace_reference estable, organization_reference padre obligatorio, nombre, propósito/tipo operativo, estado, timestamps y metadatos mínimos. Entitlements y límites son relaciones Core, no valores confiables que un cliente pueda insertar en un request. En el modelo inicial cada workspace pertenece a una sola organización; jerarquías futuras permanecen dentro de ella.

Reglas de membresía e instalación:

- Identidad debe tener acceso comprobado al workspace, por membership explícita o regla de herencia aprobada desde su organización; nunca por mera posesión del workspace_reference.
- Consumer se registra globalmente en Core. ConsumerAssignment/ConsumerInstallation habilita una versión del consumer en uno o más workspaces.
- Workspace Entitlements restringen qué capabilities puede solicitar esa instalación. La instalación no posee la licencia ni reasigna sus límites.
- Consumers no son hijos permanentes de la organización. La asignación por workspace puede revocarse sin borrar el registro global.

Todo acceso a datos debe usar contexto resuelto por Core. Acceso a otro workspace u organización requiere operación explícita y autorización adicional; conocer un identificador no habilita acceso. Respuestas, eventos, cachés, búsquedas y herramientas de IA deben aplicar el mismo scope.

## 6. Relaciones del modelo

Identity —membership→ Organization  
Organization —contiene→ Workspace  
Identity —membership/assignment→ Workspace  
Workspace —instala/habilita→ Consumer  
Consumer —declara/solicita→ Capability  
Organization —posee→ Organization License  
Organization License —limita→ Workspace Entitlements  
Workspace Entitlement —habilita dentro del workspace→ Capability  
AuthorizationEngine —decide sobre→ Identity + Organization + Workspace + Consumer + Capability + Action

Las memberships son entidades explícitas: identidad y organización no forman una relación fija uno-a-uno. La relación Workspace–Consumer también debe ser explícita y versionada. Ninguna relación por sí sola crea ExecutionGrant.

## 7. Integración con Core Pipeline

Request → Identity Resolution → Organization Resolution → Workspace Resolution → License Evaluation → Entitlement Evaluation → Capability Evaluation → AuthorizationEngine TypeScript → ExecutionGrant → Runtime

| Etapa | Validación | Fallo |
|---|---|---|
| Request/System Entry | Contrato, autenticación y correlación; no confiar en identity/org/workspace aportados como prueba. | Request inválido o sesión sin verificar: rechazar antes de cargar datos. |
| Identity | Resolver subject autenticado a identidad interna activa. | Sin identity, issuer no confiable, token expirado o identidad deshabilitada: DENY. |
| Organization | Resolver membership activa y organización accesible para esa identidad. | Organization inexistente, membership ausente/revocada o selector ambiguo: DENY. |
| Workspace | Confirmar que existe, pertenece a la organización resuelta y es accesible para identidad. | Sin workspace, fuera de la organización, inactivo o membership insuficiente: DENY. |
| License | Evaluar licencia de organización, país/alcance, vigencia y límites globales. | Sin licencia, suspendida/vencida/revocada o fuera de alcance: DENY. |
| Entitlement | Verificar asignación de capability/bundle al workspace y límites disponibles. | Sin entitlement, revocado, vencido o cuota agotada: DENY. |
| Capability | Validar referencia canónica activa, versión/compatibilidad y declaración del consumer instalado en ese workspace. | Consumer no registrado/no instalado, capability no asignada, desconocida o retirada: DENY. |
| AuthorizationEngine | Emitir única decisión final para principal, relaciones, contexto, consumer, capability, acción y política. | DENY, UNKNOWN, error o evidencia incompleta: no grant. |
| ExecutionGrant | Firmar solo tras ALLOW con actor, org, workspace, consumer, capability/acción, licencia/entitlement y expiración. | Firma, auditoría o claims inconsistentes: no dispatch. |
| Runtime | Verificar firma/vigencia/binding, ejecutar y registrar resultado. | Grant inválido: rechazo técnico antes de ejecutar; Runtime no recalcula permisos. |

AuthorizationEngine TypeScript es la autoridad decisora aprobada. Resolvers y evaluadores de license/entitlement proporcionan evidencia y condiciones; no crean una decisión alternativa. Runtime Python no vuelve a autorizar.

## 8. Integración con System AI

System AI puede conocer el ecosistema mediante APIs de lectura y eventos de lifecycle gobernados por Core. Core entrega solo los atributos necesarios para la tarea, aplica el scope de organización/workspace y filtra PII. Vistas agregadas pueden apoyar análisis de evolución sin exponer datos cross-tenant identificables cuando no se requieran.

Para cambios, System AI envía propuestas o comandos a servicios Core. Core valida permisos, policy, impacto, aprobación humana cuando corresponda y auditoría antes de mutar estado. System AI no consulta bases directamente ni deriva acceso de su rol de asistente.

Si System AI actúa como agente, se registra como identidad no humana con owner/delegante, credencial propia, límites y expiración. Cada acción se atribuye tanto al agente como al principal que delegó. No usar credencial administrativa global ni permitir que el agente amplíe su scope.

## 9. Seguridad fail-closed

- Sin identidad autenticada y activa: DENY.
- Sin membership vigente de identidad a organización: DENY.
- Sin organización activa o tenancy consistente: DENY.
- Sin workspace o si pertenece a otra organización: DENY.
- Sin acceso de identidad al workspace: DENY.
- Consumer no registrado, instalación no habilitada en workspace o versión no permitida: DENY.
- Capability desconocida, no vigente, no declarada o no asignada por entitlement: DENY.
- Licencia/entitlement inválido o límite agotado: DENY.
- Referencias ambiguas, contexto inconsistente o provider no disponible/no verificable: DENY.
- No emitir ExecutionGrant ni llamar al Runtime ante cualquier etapa no positiva.

Los identificadores de usuario, organización y workspace son referencias, no credenciales. No usar consumer_id como identidad humana, no inferir pertenencia por dominio de correo y no completar campos con defaults. Registrar accesos y cambios con request_id/grant_id, actor y scope; minimizar PII.

## 10. Riesgos y bloqueos

| Riesgo/bloqueo | Impacto | Mitigación propuesta |
|---|---|---|
| Identidad de aplicación confundida con usuario | Se pierde atribución y aumenta suplantación. | Separar consumer_reference de identity_reference y resolver desde autenticación real. |
| organization_reference único en Identity | Impide memberships multi-organización y selecciona tenant incorrecto. | Usar memberships con scope, estado y fechas. |
| Tenant y Organization duplicados sin definición | Fallas de aislamiento y referencias inconsistentes. | Definir cardinalidad y relación técnica explícita. |
| Workspace es solo string/contexto | IDOR y cruce entre organizaciones. | Provider que valide padre, estado, memberships y aislamiento. |
| Consumer Registry global sin instalación por workspace | Un consumer registrado podría asumirse habilitado en todos los tenants. | ConsumerAssignment explícita, versionada y revocable. |
| Identidad/providers en memoria | Estado no durable ni apto para autenticar. | Providers conectados a fuentes reales con lifecycle y auditoría. |
| Resolver One/sandbox como autoridad global | Referencia no vacía puede parecer identidad validada. | Mantenerlo como adaptación; solo Core Provider afirma Identity. |
| System AI con lectura global/escritura directa | Exposición cross-tenant y cambios sin autorización. | APIs scoped, mínimo privilegio, delegación y auditoría de herramientas. |
| Memberships cacheadas tras revocación | Acceso permanece activo. | Versionar estado, invalidar caché y comprobar al emitir grant. |

Bloqueos actuales para implementación:

- No existe Identity Provider conectado a autenticación real.
- No hay Organization Provider, tenant mapping ni membership Identity–Organization.
- No hay Workspace Provider, membership ni política de aislamiento implementada.
- Consumer Registry e Identity Runtime parten de registros en memoria; no hay composición productiva común.
- RuntimeContext y Adapter transportan referencias que no prueban relaciones.
- System Runtime Python tiene una trayectoria con AuthorizationRuntime; debe alinearse con la autoridad TypeScript y ExecutionGrant aprobados.
- No existe ExecutionGrant en los contratos auditados.

## 11. Roadmap

1. Aprobar el modelo Identity/Organization/Workspace, memberships, cardinalidades y relación Tenant–Organization.
2. Crear providers reales de Identity, Organization y Workspace con fuentes, lifecycle, memberships y auditoría.
3. Integrar resoluciones con License Provider y asegurar que la licencia pertenezca a Organization.
4. Integrar Workspace Provider con Entitlement Provider, instalación de consumers y aislamiento.
5. Integrar resultados resueltos con AuthorizationEngine TypeScript como única autoridad de decisión.
6. Generar ExecutionGrant firmado con referencias y scopes resueltos, expiración y policy version.
7. Conectar Runtime para validar grant, ejecutar y registrar sin autorización Python duplicada.
8. Certificar después de evidencia E2E real de identidad, membership, organización, workspace, licencia, entitlement, decisión, grant y ejecución.

## Próximo paso recomendado

Aprobar primero las cardinalidades y límites: identidad global con múltiples memberships; organización como tenant raíz lógico; workspace perteneciente a una organización; y ConsumerAssignment explícita por workspace. Después seleccionar fuentes reales de autenticación e identidad y definir quién puede crear organizaciones y asignar administradores/workspaces mediante APIs Core.

Este documento es de diseño solamente. No modifica código, paquetes, consumidores ni certificaciones; no incluye commits ni pushes. La implementación queda pendiente de aprobación.
