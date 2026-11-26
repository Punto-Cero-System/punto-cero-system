# SYSTEM CORE LICENSE AND ENTITLEMENT MODEL

Fecha de auditoría: 2026-11-02  
Alcance de lectura: packages/contracts, packages/consumer-registry, packages/runtime-contracts, packages/system-runtime y packages/universal-adapter.  
Tipo de entrega: diseño conceptual; no implementa código.

## 1. Resumen ejecutivo

Se propone un modelo jerárquico donde la licencia comercial pertenece a una organización, los entitlements distribuyen dentro de esa organización el uso de capacidades a workspaces, y los consumers declaran qué capacidades pueden solicitar. Ninguna de esas capas concede por sí sola permiso a una persona para ejecutar una acción.

System Core mantiene la autoridad global. En cada request, Core resuelve identidad, organización y workspace; valida licencia y entitlement; comprueba consumer y capability; y entrega la decisión final a AuthorizationEngine TypeScript. Solo después de ALLOW, Core emite un ExecutionGrant firmado. Runtime Python verifica el grant y ejecuta; no crea licencias, no evalúa entitlements y no autoriza.

La auditoría encontró piezas parciales: LicensePlan/LicensingEngine en memoria vinculados a consumers; declaraciones de capabilities en Consumer Registry; contratos neutrales de RuntimeCapability y RuntimeContext; y un Capability Registry Python separado que resuelve capacidades sobre una determinación favorable de autorización. No se encontró un modelo de Workspace Entitlement, License Provider, provisioning organizacional ni grant integrado. Las piezas existentes no forman actualmente un modelo global operativo.

## 2. Auditoría actual

Leyenda: ✅ existe como concepto o pieza utilizable; 🟡 parcial/prototipo, sin integración productiva completa; ❌ no encontrado en el alcance auditado.

| Área | Estado | Evidencia y limitación |
|---|---:|---|
| Organización y workspace | 🟡 | contracts incluye Context con organizationId y workspace; runtime-contracts RuntimeContext incluye organization/workspace. Son referencias estructurales, no modelos de provisioning, pertenencia o ciclo de vida conectados. |
| Consumer Registry | 🟡 | ConsumerUniversal declara id, tipo, estado y capabilities. DefaultConsumerRegistry usa un Map en memoria. Bootstrap declara puntocero-business y capabilities, pero no es una fuente persistente ni representa licencias o workspaces. |
| Consumer capabilities | ✅ / 🟡 | La lista declarativa está modelada y el AuthorizationEngine comprueba que la capability esté declarada por el consumer. No prueba que exista en un catálogo global vigente ni que esté licenciada/asignada al workspace. |
| LicensePlan | 🟡 | Tiene planId, consumerId, nombre, estado, enabledCapabilities, límites y timestamps de creación/actualización. Está ligado directamente a consumerId; no contiene organization_reference, workspace, fechas de inicio/fin, país, verticales, versión de términos ni referencia de provisioning. |
| LicenseStatus | 🟡 | Incluye ACTIVE, TRIAL, EXPIRED y SUSPENDED. No hay un estado explícito REVOKED ni vigencia calculada desde fechas en el modelo revisado; LicensingEngine confía en el estado almacenado. |
| LicensingEngine | 🟡 | Evalúa en memoria por consumerId si existe una licencia, no está EXPIRED/SUSPENDED y contiene la capability. TRIAL se acepta. No consulta un proveedor, no evalúa licencia organizacional/workspace ni registra entitlements. |
| Workspace Entitlement | ❌ | No se encontró entidad/registro que asigne al workspace un subconjunto de capacidades de la licencia organizacional ni límites propios. |
| Catálogo de capabilities | 🟡 | RuntimeCapability en runtime-contracts contiene referencia, estado y allowed; el Capability Registry Python tiene estados/versionado y resolución determinista. No implementa licencia ni workspace entitlement. Su contrato actual recibe una autorización favorable para resolver, por lo que no es el control de catálogo previo a la autorización TypeScript propuesto aquí. |
| Grant de ejecución | ❌ | RuntimeAuthorization y RuntimeCapability no son un ExecutionGrant firmado. No se encontró grant con referencias de licencia/entitlement ni verificación runtime asociada en los paquetes auditados. |
| Flujo de autorización | 🟡 | AuthorizationEngine TypeScript está en Consumer Registry, pero el Universal Adapter crea un registry/motor propios, pasa identidad vacía en su ruta principal y no llama LicensingEngine. System Runtime Python también tiene AuthorizationRuntime; esto debe resolverse según el modelo de autoridad aprobado. |
| Universal Adapter | 🟡 | Mapper convierte consumerId en identity_reference y capability en action/capability_reference. Esa transformación normaliza campos; no valida identidad, organización, licencia ni entitlement. El Adapter llama directamente al Bridge en su ruta actual. |
| Contratos Runtime | 🟡 | RuntimeRequest/Response, RuntimeContext, RuntimeAuthorization y RuntimeCapability están definidos y versionados. No enlazan en un contrato verificable licencia, entitlement y workspace, ni portan ExecutionGrant. |

### Hallazgo sobre el contrato público de Context

El contrato público Context expone organizationId, workspace y un campo license con valores open/pro/enterprise/custom. Esto mezcla una referencia de contexto con una etiqueta simplificada de plan. No identifica licencia contractual, versión, sujeto, vigencia, entitlements o límites; debe tratarse como dato conceptual, no como evidencia comercial o de acceso.

### Hallazgo sobre Capability Registry Python

El Capability Registry de system-runtime es un componente distinto de un entitlement. Su documentación lo limita a resolver una capability vigente tras una autorización favorable, sin autorizar, conocer consumers, construir contexto ni auditar. En el modelo propuesto, el catálogo Core valida que la referencia exista y esté vigente antes de AuthorizationEngine; después de un grant válido, Runtime puede resolver el manejador de ejecución correspondiente. Esa resolución operacional no cambia el alcance de permiso.

## 3. Modelo propuesto

Jerarquía de autorización:

Organization  
↓ posee contrato  
Organization License  
↓ habilita productos, capabilities y límites máximos  
Workspace Entitlements  
↓ asignan una parte del alcance contratado  
Consumer Capability Declaration  
↓ identifica qué operación pide la aplicación  
Core Authorization Decision  
↓ produce ALLOW o DENY para principal + contexto + acción  
ExecutionGrant  
↓ prueba firmada y acotada para una ejecución concreta

La elegibilidad efectiva se obtiene por intersección:

- la licencia de organización está vigente y cubre la capability/vertical/mercado;
- los límites organizacionales permiten el uso;
- existe un entitlement vigente que asigna esa capability al workspace solicitado y sus límites no están agotados;
- el consumer está activo y declara la capability canónica;
- la capability está publicada y vigente en el catálogo Core;
- la identidad pertenece a la organización/workspace y AuthorizationEngine permite la acción;
- para ejecutar, existe un ExecutionGrant firmado y válido.

Cualquier condición falsa, desconocida o no verificable impide emitir el grant. Las licencias y entitlements restringen el conjunto posible; no reemplazan la autorización por request.

## 4. Organization License

### Propósito

Representa el acuerdo de producto/servicio que System Core reconoce para una organización. Es la fuente de los módulos incluidos, alcance comercial, vigencia y límites globales. Una organización no obtiene una licencia por aparecer en Consumer Registry.

### Datos conceptuales

- license_reference y organization_reference;
- plan/SKU y versión de los términos aplicables;
- estado: trial, active, suspended, expired, revoked u otro estado gobernado;
- issued_at, valid_from, valid_until y renovación;
- mercado/país/jurisdicción y restricciones de elegibilidad;
- módulos o bundles contratados, incluidos productos verticales;
- límites globales: usuarios, workspaces, concurrencia, almacenamiento, volumen u otras unidades medibles;
- origen de provisioning, referencia comercial y actor/servicio que realizó el cambio;
- historial de cambios, suspensión, revocación y auditoría.

No almacenar información de pago sensible dentro del grant de ejecución. El sistema comercial puede ser fuente de los eventos contractuales; System Core valida y mantiene la proyección gobernada que usa el pipeline. El estado contractual debe tener versión y fuente confiables.

### Ejemplo conceptual

Organización: Punto Cero Colombia  
Plan: Enterprise  
Módulos contratados: Legal, Medical, Business y AI  
Límites globales: administrados por contrato  
Workspaces: los administra la organización dentro de los límites del plan

El ejemplo no implica que exista hoy una licencia o provisioning operativo para esa organización.

## 5. Workspace Entitlement

### Propósito

Es la asignación Core de capacidades y presupuesto de uso de una licencia organizacional a un workspace. Es siempre subordinado a la licencia: no puede añadir productos, capabilities o límites que la licencia padre no conceda.

### Datos conceptuales

- entitlement_reference;
- organization_reference, workspace_reference y license_reference;
- conjunto de capability references o bundles asignados;
- estado y vigencia;
- cuotas asignadas al workspace, con máximo no superior al saldo organizacional;
- actor/servicio autorizado por Core que solicitó o aplicó el cambio;
- versión, timestamps y referencias de auditoría;
- política de revocación y propagación.

### Ejemplo conceptual

Organización: Punto Cero Colombia  
Workspace: Legal Bogotá  
Entitlements: legal.case.manage, legal.documents.ai, legal.analytics  
Límites asignados: una porción de usuarios y cuota contratada

Un workspace no puede activar por sí mismo una capability no cubierta por su Organization License. La delegación administrativa puede permitir a un administrador de organización solicitar cambios, pero la API de Core valida alcance, límites, vigencia y audita la asignación. La autoridad sigue siendo Core.

## 6. Consumer Capabilities

Consumer Capability Declaration describe la superficie que una aplicación está preparada y autorizada técnicamente para solicitar. No es una licencia, un entitlement ni una autorización.

Ejemplo conceptual:

Consumer: puntocero-business  
Capabilities declaradas: business.sales.view, business.inventory.manage, business.reports.view

Reglas propuestas:

- El consumer declara capabilities durante su registro/versionado; Core valida formato, propietario, estado y compatibilidad con el catálogo.
- Una vertical puede proponer o declarar capabilities de su producto; Core gobierna publicación, naming, versionado y estado global.
- La declaración no asigna capability a una organización/workspace ni hace que una solicitud sea ALLOW.
- El request debe usar una referencia canónica y una acción vinculada a esa capability.
- Capability retirada, no vigente o desconocida falla cerrado.
- No tratar nombres como business.* como permisos implícitos; el namespace ayuda a organizar, pero el permiso se deriva de licencia + entitlement + contexto + AuthorizationEngine.

Conviene separar tres registros lógicos: catálogo global de capabilities vigentes; declaraciones de capabilities por consumer/version; y asignaciones efectivas por workspace. Un solo campo enabledCapabilities en LicensePlan no representa las tres relaciones.

## 7. Autoridad y flujo del Core Pipeline

### Autoridades

| Operación | Autoridad propuesta | Delegación permitida |
|---|---|---|
| Crear/actualizar/revocar Organization License | System Core License Provider, usando fuente comercial autorizada. | Servicio comercial puede originar eventos; solo Core los valida y proyecta para ejecución. |
| Publicar/versionar capability global | Gobierno de System Core. | Vertical puede proponer y mantener su declaración, no activar el catálogo global unilateralmente. |
| Asignar/cambiar/revocar workspace entitlement | System Core Entitlement Provider. | Admins delegados pueden solicitar cambios dentro de límites; Core valida y registra. |
| Evaluar license/entitlement por request | Licensing/Entitlement evaluators bajo Core. | Runtime y consumidores no participan. |
| Emitir decisión final | AuthorizationEngine TypeScript del System Core. | Ninguna vertical ni Runtime emite una decisión global alternativa. |
| Emitir ExecutionGrant | Servicio firmante de System Core después de ALLOW. | Solo el servicio Core autorizado. |
| Validar grant y ejecutar | System Runtime valida claims/firma y ejecuta. | No recalcula permisos ni modifica grants. |

### Flujo por request

Request  
↓  
Identity Resolution: validar principal autenticado y estado.  
↓  
Organization Resolution: resolver organización activa y pertenencia del principal.  
↓  
Workspace Resolution: comprobar existencia, estado, organización padre y acceso del principal.  
↓  
License Evaluation: obtener Organization License vigente, módulos y límites globales aplicables.  
↓  
Entitlement Evaluation: comprobar asignación vigente de la capability/bundle al workspace y límites disponibles.  
↓  
Capability Check: comprobar catálogo vigente, compatibilidad consumer/version y declaración de la capability solicitada.  
↓  
AuthorizationEngine: decidir ALLOW/DENY para principal, organización, workspace, consumer, capability, acción, contexto y policy version.  
↓  
ExecutionGrant: firmar referencias y vencimiento acotados; emitir solo tras ALLOW y registro de auditoría.  
↓  
Runtime: verificar grant, ejecutar y registrar resultado.

La resolución de catálogo antes de AuthorizationEngine solo confirma que la capability existe, está vigente y está disponible para evaluación. No significa que esté autorizada. El Runtime puede hacer resolución técnica del manejador tras verificar grant, pero no puede cambiar el permiso.

### Entitlement y límites de uso

Los límites organizacionales y de workspace deben medirse con unidades explícitas y reglas de concurrencia. Para cuotas consumibles, Core debe reservar o descontar de forma atómica antes de permitir una ejecución que pueda exceder el límite; no basta con consultar un contador eventualmente consistente. La semántica ante cancelación, reintento y fallo debe estar definida y correlacionada con request_id/grant_id.

## 8. Integración con ExecutionGrant

El ExecutionGrant es generado por System Core después de la decisión ALLOW. El Runtime lo valida; el Bridge lo transporta; la vertical lo recibe solo como resultado indirecto del flujo y no puede fabricarlo.

Claims conceptuales requeridos:

| Claim | Razón |
|---|---|
| grant_id, request_id | Correlación, deduplicación y auditoría. |
| issuer=System Core, audience=System Runtime | Identificar la autoridad emisora y limitar el destinatario. |
| identity_reference | Principal resuelto que originó la ejecución. |
| organization_reference, workspace_reference | Ámbito organizacional y asignación de entitlement evaluados. |
| consumer_reference | Aplicación registrada cuya declaración se validó. |
| capability_reference, capability_version, action | Operación específica permitida. |
| license_reference | Licencia organizacional evaluada. |
| entitlement_reference(s) | Asignación de workspace que cubre la capability. |
| policy_version | Versión de política usada por AuthorizationEngine. |
| issued_at, expires_at | Vigencia limitada del permiso de ejecución. |
| contract_version, key_id, firma | Verificación criptográfica, rotación y evolución del contrato. |
| digest de request/payload y nonce | Integridad del contenido y protección contra replay. |

El vencimiento del grant no puede sobrepasar la expiración de identidad/sesión, Organization License, entitlement ni el TTL máximo definido por Core. Si hay varias fuentes de caducidad, aplica la más temprana. El Runtime rechaza grant vencido, revocado, alterado, repetido o destinado a otra audiencia; esa verificación no constituye una segunda decisión de autorización.

## 9. Seguridad y fail-closed

- Sin identidad verificable: DENY.
- Sin organización o relación válida: DENY.
- Sin workspace activo o perteneciente a la organización: DENY.
- Sin licencia, con licencia vencida/suspendida/revocada, o fuera de alcance de producto/país: DENY.
- Sin entitlement vigente para esa capability en el workspace: DENY.
- Sin capability catalogada y vigente o no declarada por el consumer: DENY.
- Límite global o workspace agotado: DENY o respuesta de cuota agotada según contrato; nunca emitir grant.
- AuthorizationEngine DENY, UNKNOWN, error o evidencia incompleta: no grant y no dispatch.
- Firmante, fuente de verdad o auditoría obligatoria no disponibles: no emitir ni ejecutar.
- Grant inválido en Runtime: rechazo antes de ejecución, con evento técnico de verificación.
- No sustituir valores ausentes por defaults, consumerId, nombres de organización ni capability derivada.

Las claves privadas del firmante permanecen bajo custodia Core. Runtime usa claves públicas y versión soportada configuradas de manera segura. Revocaciones futuras se aplican antes de emitir grants; grants emitidos deben tener vida corta y un mecanismo definido de revocación para invalidaciones urgentes. Registrar quién cambió licencias/entitlements, valor anterior/nuevo, causa, vigencia y resultado de propagación, sin incluir secretos innecesarios.

## 10. Modelo comercial futuro

| Perfil | Representación del modelo |
|---|---|
| Usuario gratuito | Persona asociada a una organización personal con plan Free y workspace inicial; límites y capabilities explícitos, sin bypass de identidad/licensing. |
| Profesional independiente | Organización de tipo profesional/individual con plan y límites propios; puede operar uno o más workspaces según el plan. |
| Empresa | Organización con licencia por contrato; administrador delegado gestiona workspaces y sus entitlements dentro de cuotas. |
| Organización grande | Límites por organización, unidades/filiales según modelo aprobado, entitlements por workspace, delegación y auditoría central; evitar copiar licencias sin relación padre. |
| Licencias por país | País/jurisdicción y elegibilidad forman parte del alcance contractual; bundles pueden variar según disponibilidad/regulación local. La geografía no se infiere solo del nombre del workspace. |
| Licencias por vertical | Módulos verticales son bundles del catálogo Core vinculados a la licencia y asignables por entitlement; los consumidores no se convierten en autoridades comerciales. |
| Marketplace futuro | Productos de terceros pueden proponer listings/bundles; Core aprueba catálogo, proveedor, términos y entitlement. La transacción del marketplace no firma grants: Core provisiona la licencia/asignación y sigue siendo autoridad. |

El modelo debe permitir add-ons y múltiples referencias contractuales por organización sin multiplicar el concepto de permiso. Cuando una organización tenga más de una licencia, Core debe resolver explícitamente precedencia, superposición, límites y revocación; no sumar capacidades ambiguamente.

## 11. Roadmap

1. Aprobar el modelo conceptual, incluido el sujeto organizacional de la licencia, semántica de cuotas y delegación de admins.
2. Crear el License Provider con fuente, persistencia, ciclo de vida, vigencia, suspensión/revocación y auditoría.
3. Crear el Entitlement Provider con relación Organization License → Workspace → capabilities y límites asignados.
4. Integrar License y Entitlement evaluators al AuthorizationEngine/Core Pipeline; hacer que UNKNOWN falle cerrado.
5. Integrar referencias de licencia/entitlement/policy y expiración en ExecutionGrant firmado.
6. Integrar Runtime para validar grants, ejecutar y registrar resultados; quitar del flujo de grant cualquier autorización Python duplicada.
7. Certificar solo tras evidencia E2E real que demuestre identity/org/workspace, license, entitlement, capability, decisión TypeScript, grant verificado y ejecución Runtime.

## 12. Riesgos y bloqueos

| Riesgo o bloqueo | Consecuencia | Resolución propuesta |
|---|---|---|
| LicensePlan ligado al consumer | Una app aparece como titular comercial; no se puede administrar una organización con workspaces. | Reorientar el modelo a organization_reference y separar asignaciones. |
| No hay Entitlement Provider | No se puede limitar por workspace de manera gobernada. | Provisionamiento Core con historia, vigencia y revocación. |
| Capability es una lista de strings | Typos, cambios incompatibles o capabilities retiradas pueden evaluarse mal. | Catálogo canónico versionado y estado explícito, más declaración por consumer/version. |
| Licencia sin fechas ni fuente de provisioning | Estado ACTIVE puede quedar obsoleto. | Fechas, eventos firmados/fiables, versión y consulta/reconciliación del estado. |
| Consumer Registry en memoria | Reinicio o instancia nueva pierde registros y no garantiza consistencia. | Fuente persistente y Composition Root común antes de uso productivo. |
| Adapter crea su propia autoridad y no consulta licensing | Puede divergir del estado central o llegar al Bridge sin entitlement. | Convertirlo en cliente de System Entry; decisiones y provisioning solo en Core. |
| Capability Registry Python espera autorización propia | Puede reforzar una doble autoridad o invertir el orden del flujo. | Separar catálogo de capability Core de resolución técnica del handler Runtime; respetar grant firmado. |
| Cuotas concurrentes | Dos requests pueden consumir más que el límite disponible. | Reservas atómicas/idempotentes y conciliación de resultados. |
| Revocación y grants en vuelo | Una licencia revocada podría dejar grants previos utilizables. | TTL corto, revocation check verificable y política explícita de ejecución en curso. |
| País/vertical/marketplace sin gobernanza | Capacidades comercialmente inaplicables o exposición de datos. | Validaciones de elegibilidad en Core y aprobación del catálogo antes de provisionar. |

### Bloqueos actuales para implementación

- Organization License y Workspace Entitlement son conceptos nuevos; no existen como modelos conectados.
- El LicensePlan actual es in-memory, consumer-scoped y carece de vigencia temporal completa.
- No hay fuentes de verdad/provisioning persistente para licencias y entitlements.
- El catálogo/runtime de capability no equivale a la asignación comercial efectiva al workspace.
- El contrato Runtime y ExecutionGrant no transporta referencias firmadas de licencia y entitlement.
- Universal Adapter y System Runtime necesitan alinearse al límite aprobado: TypeScript Core decide; Runtime verifica grant y ejecuta.

## Próximo paso recomendado

Aprobar el modelo conceptual y resolver explícitamente tres decisiones antes de implementarlo: quién es el titular legal/comercial de una Organization License; qué rol puede asignar/revocar Workspace Entitlements y con qué límites; y cómo se contabilizan/reservan cuotas concurrentes. Después crear License Provider y Entitlement Provider bajo System Core.

Este documento es de diseño solamente. No modifica código, consumidores ni certificaciones y no incluye commits ni pushes.
