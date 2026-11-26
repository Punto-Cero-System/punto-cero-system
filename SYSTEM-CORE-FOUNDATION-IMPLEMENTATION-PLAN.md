# SYSTEM CORE FOUNDATION IMPLEMENTATION PLAN

Fecha de auditoría: 2026-11-02  
Fase completada: Fase 1 — auditoría y plan, solo lectura.  
Estado: pendiente de aprobación antes de implementar contratos, providers, pipeline o tests.

## 1. Propósito

Este plan identifica las ubicaciones existentes para implementar la Foundation aprobada en docs/governance/SYSTEM-CORE-FOUNDATION-ARCHITECTURE-DECISION.md. La recomendación es evolucionar los módulos Core que ya tienen el ownership más cercano, retirar los stubs que contradicen la decisión y conectar una única ruta de ejecución. No crear un segundo stack ni gateways por vertical.

Principios adoptados:

- System Core resuelve contexto, evalúa entitlement y autoriza.
- AuthorizationEngine TypeScript, instanciado una sola vez en el Core Pipeline, es la autoridad decisora.
- Runtime Python queda fuera de esta implementación; más adelante verificará grants y ejecutará.
- Runtime Bridge sigue siendo transporte.
- Consumers y Universal Adapter no mantienen authorities privadas.
- Esta fase no modifica código, manifests, tests, certificaciones ni consumers.

## 2. Auditoría de estructura actual

### Monorepo y aplicaciones

- El root declara workspaces packages/* y apps/* en package.json y pnpm-workspace.yaml.
- context-engine, consumer-registry, system-commercial, system-control-plane y apps/portal tienen package.json.
- execution-orchestration, system-multi-tenant, system-global-administration, system-capability-registry, system-subscription, runtime-contracts y apps/gateway no tienen package.json en sus ubicaciones actuales. Sus carpetas y archivos no son por sí solos paquetes pnpm registrados.
- apps/gateway solo contiene README: lo describe como punto futuro de comunicación técnica, sin APIs, conexión Core o autenticación.
- apps/portal sí tiene manifiesto, pero su README lo limita a presentación/UI estática; no es Composition Root ni autoridad.
- No existe apps/system-core actualmente.

### Paquetes y hallazgos

| Módulo | Estado actual | Uso posible en el plan |
|---|---|---|
| packages/context-engine | Paquete existente que contiene IdentityUniversal, ContextIdentity, OrganizationContext, WorkspaceContext, TenantUniversal, UniversalContext y ContextResolver. Su README excluye autenticación, persistencia, usuarios y permisos. DefaultResolver devuelve identity/organization/workspace/license con valores default y status active. | Base existente para referencias y resolución de contexto; evolucionar internamente con providers/resolvers Core que consuman datos reales. No tratar DefaultResolver o sus defaults como evidencia operativa. |
| packages/consumer-registry | Paquete existente con DefaultConsumerRegistry en memoria, ConsumerUniversal y capabilities declarativas, bootstrap y AuthorizationEngine. También contiene LicensingEngine con Map consumer-scoped. | Mantener registro global de consumers y declarations. El AuthorizationEngine puede inyectarse al pipeline, no al Adapter. LicensingEngine actual no es provider de licencias; debe consumir decisiones/datos del provider o retirarse como store duplicado. |
| packages/system-commercial | Paquete existente con CommercialAccount, SystemLicense, SystemPlan, LicenseManager, CommercialManager y SubscriptionManager. La licencia/account actual se liga a tenantId y consumerId; los managers declaran lifecycle comercial. | Ubicación candidata para la autoridad de datos comerciales y LicenseProvider, evolucionando el modelo hacia titular Organization. El contrato actual no cumple ese modelo y requiere alineación antes de uso. |
| packages/system-multi-tenant | Carpeta sin manifest, con Tenant y ConsumerLink. Los servicios se describen como observadores; TenantManagerDefault y ConsumerLinkManagerDefault fabrican referencias como s11-universal, s29-s31-default y status active. | No usar como Tenant Provider, Organization Provider o fuente de verdad. Puede informar migración/compatibilidad; los datos default no deben llegar a decisiones. |
| packages/system-capability-registry | Carpeta sin manifest. CapabilityManager/CapabilityAssignmentManager son observadores, devuelven campos UNKNOWN/DEFINED o validado fijo y dicen no crear capabilities. Sus assignments apuntan a territorio/operador/tenant, no al modelo Organization→Workspace decidido. | Candidato para evolución del catálogo global Core, no provider operativo actual. Debe definirse una sola autoridad de catálogo y alinearse con Consumer declarations y Workspace Entitlements. |
| packages/system-subscription | Carpeta sin manifest; SubscriptionManager es un observer que devuelve UNKNOWN/DRAFT, sin crear entradas. | No usar como subscription provider autoritativo en su estado actual. Evitar una segunda fuente comercial paralela a system-commercial. |
| packages/system-global-administration | Modelos AdminProfile/AdminSession y AdminConsole con scope observe/recommend. Defaults devuelven identidad s11-universal y permisos/profiles sintéticos. Sin autenticación nueva. | No es Identity Provider ni Membership Resolver. Mantener administración de plataforma separada de identidad/roles de clientes. |
| packages/system-control-plane | Tiene package.json y modelos/servicios de control administrativo/configuración. No se encontró un flujo de login ni providers de usuarios/organizaciones/workspaces; AdminManager no sustituye Identity Provider. | Puede alojar operaciones administrativas del control plane tras conectarlas al Core, pero no es el resolver del pipeline ni la autoridad de identidad de tenants. |
| packages/execution-orchestration | Directorio existente sin manifest. Tiene ExecutionRequest, ExecutionContext, ExecutionValidator, ExecutionCoordinator y ExecutionOrchestrator. El orquestador valida presencia de strings y devuelve ALLOW simulado; tiene comentarios “en implementación real” y delegación hacia UniversalAdapter. | Evolucionar esta ubicación in-place para CoreExecutionPipeline. No crear otro paquete/pipeline. Antes debe eliminarse el camino simulado y evitar dos coordinadores accesibles. |
| packages/runtime-contracts | Modelos TypeScript/Python y schemas JSON para RuntimeRequest/Response/Identity/Context/Authorization/Capability, pero sin package.json. No incluye ExecutionGrant. | Fuente candidata para el contrato wire compartido de Runtime/Bridge después de aprobarlo. No poner aquí los providers internos de Core. |
| packages/contracts | Contratos públicos consumibles por paquetes/consumers; Context/Workspace/Capability son conceptuales y tienen acoplamiento/limitaciones heredadas. | Evitar colocar providers internos o cambiar contratos públicos en esta fase. Los nuevos contratos Foundation deben permanecer Core-owned; promover tipos públicos requiere decisión independiente. |
| apps/gateway | Solo documentación de futuro gateway; sin app ejecutable ni manifest. | Candidato a evolucionar como el único System Entry/host Core si se aprueba. No crear gateways por vertical ni confundirlo con Runtime Bridge. |
| apps/portal | UI placeholder con package.json y dependencia de contracts/core-client; no tiene autenticación ni sesiones. | No usar como Composition Root. |

### Dependencias actuales relevantes

- context-engine y consumer-registry dependen de packages/contracts mediante workspace:^.
- universal-adapter depende de contracts y consumer-registry; su implementación instancia DefaultConsumerRegistry y AuthorizationEngine propios, y mapea consumerId como identity_reference antes del dispatch al Bridge.
- system-commercial depende de system-operations/system-production; su modelo actual no está conectado a Organization Provider o Workspace Entitlement.
- execution-orchestration no declara dependencias de workspace; sus imports y dependencias conceptuales vienen de generaciones previas y deben mapearse a paquetes actuales durante implementación.
- Los contratos Runtime están repartidos entre archivos TS/Python/schemas sin manifest de paquete; el contrato ExecutionGrant debe tener una única fuente versionada para evitar drift.
- No se ejecutaron build/tests en esta fase. La auditoría es estática y de lectura.

## 3. Ubicación correcta propuesta

### Identity Provider y Identity Resolver

**Paquete candidato:** packages/context-engine.  
**Puntos actuales:** src/models/Identity.ts, src/models/ContextIdentity.ts y src/resolver/index.ts.  
**Archivos candidatos tras aprobación:** src/providers/IdentityProvider.ts y src/resolver/IdentityResolver.ts.

IdentityProvider debe resolver/mapear una identidad interna desde una aserción ya autenticada de un proveedor de autenticación confiable. No debe almacenar contraseñas ni convertir Context Engine en un login service. La autenticación externa acredita issuer/subject; Core valida esa evidencia y genera/encuentra la identidad global estable. IdentityResolver devuelve la referencia y estado de Core; no acepta consumerId como identidad.

### Organization Provider

**Paquete candidato:** packages/context-engine.  
**Punto actual:** src/models/OrganizationContext.ts.  
**Archivo candidato tras aprobación:** src/providers/OrganizationProvider.ts.

Debe evolucionar el contexto estructural a lectura/resolución de Organizations persistentes, estado, jerarquía y ownership. La autoridad lógica de la organización es Core. La licencia comercial se consulta al provider comercial, no se duplica aquí.

### Workspace Provider

**Paquete candidato:** packages/context-engine.  
**Puntos actuales:** src/models/WorkspaceContext.ts, src/models/UniversalContext.ts y el modelo Tenant heredado.  
**Archivo candidato tras aprobación:** src/providers/WorkspaceProvider.ts.

Debe verificar parent organization, estado y scope. TenantUniversal no debe utilizarse como sustituto de Organization ni como identity relation. Si infraestructura necesita tenant/partition ID, Core resuelve el mapping desde Organization.

### Membership Resolver

**Paquete candidato:** packages/context-engine, junto a Identity/Organization/Workspace resolution.  
**Puntos actuales:** no hay Membership model/resolver operativo.  
**Archivos candidatos tras aprobación:** src/models/MembershipContext.ts y src/resolver/MembershipResolver.ts.

Debe resolver OrganizationMembership y WorkspaceMembership, roles scoped, estado, vigencia y revocación. No asigna product capabilities; esa elegibilidad se obtiene de License/Entitlement. No se permite heredar todos los workspaces por ser miembro de una organization salvo regla Core explícita.

### License Provider y Entitlement Resolver

**Paquete candidato:** packages/system-commercial.  
**Puntos actuales:** models/SystemLicense.ts, CommercialAccount.ts y SystemPlan.ts; services/LicenseManager.ts y CommercialManager.ts.  
**Evolución candidata:** consolidar LicenseManager como interfaz/fachada de LicenseProvider, mover la titularidad de consumer/tenant a Organization y agregar una resolución de Entitlement bajo el mismo ownership comercial.

La salida LicenseDecision debe expresar licencia organizacional vigente, alcance y límites. EntitlementResolver valida que un Workspace reciba solo capacidades/cuotas cubiertas por esa licencia. No se debe crear una segunda licencia autoritativa en consumer-registry. El LicensingEngine actual en consumer-registry solo puede sobrevivir como evaluator puro sobre datos del provider si se define una única implementación; no debe conservar su Map ni contradecir system-commercial.

### Consumer Registry y Capability Catalog

**Consumer Registry candidato:** packages/consumer-registry, que ya posee ConsumerUniversal y declared capabilities.  
**Capability Catalog candidato:** packages/system-capability-registry, sujeto a convertir su estado observer en una fuente gobernada y registrar el paquete en el workspace.

ConsumerRegistry mantiene la identidad de la aplicación, estado, versión y declaración. Capability catalog define referencias canónicas/versionadas. Workspace Consumer Assignment vincula una versión del consumer a un workspace. Workspace Entitlements habilitan capacidades contratadas. Esas relaciones son separadas; ninguna lista de strings por sí sola da autorización.

No se debe tener un catálogo activo duplicado entre ConsumerRegistry, system-capability-registry y el Runtime Python.

### Core Execution Pipeline

**Ubicación candidata:** packages/execution-orchestration/services/CoreExecutionPipeline.ts dentro del directorio ya existente.  
**Modelos existentes relacionados:** models/ExecutionRequest.ts, ExecutionContext.ts y ExecutionResult.ts.  
**No crear:** un segundo paquete execution pipeline en otra ruta.

El pipeline nuevo debe sustituir el camino de ExecutionOrchestrator que valida solo presencia y devuelve ALLOW fijo. Debe invocar providers y motores compartidos de Core, emitir grant únicamente tras ALLOW y no delegar la decisión a UniversalAdapter. La carpeta debe recibir manifest y dependencias explícitas antes de ser consumida como package pnpm.

### ExecutionGrant y Runtime-facing contracts

El contrato compartido de request/grant/response tiene como candidato packages/runtime-contracts/typescript/models.ts, su equivalente Python y schemas. Hoy no existe ExecutionGrant y el directorio no tiene package.json. La fuente wire debe ser una sola y versionada. Los contratos internos de providers/resolvers se mantienen en sus paquetes Core owners; no se exponen automáticamente en packages/contracts.

### System Entry / Composition Root

La opción que evita crear una arquitectura paralela es evolucionar apps/gateway como un único System Entry/Composition Root para el ecosistema. Debe ser un servicio central de Core, no un gateway por vertical, y no es Runtime Bridge. Actualmente apps/gateway es solo README y requiere una decisión explícita de aplicación/manifest en una fase aprobada. apps/portal permanece UI; no usarlo para autorización o composición.

## 4. Dependencias y límites entre módulos

Flujo de dependencias recomendado:

apps/gateway (único System Entry)
→ packages/execution-orchestration (CoreExecutionPipeline)
→ context-engine (Identity/Organization/Workspace/Membership resolution)
→ consumer-registry (consumer status/declarations y AuthorizationEngine)
→ system-commercial (Organization License/Entitlement)
→ capability catalog + Workspace Consumer Assignment
→ ExecutionGrant contract en runtime-contracts
→ RuntimeBridgeClient/Bridge (transporte; integración Runtime fuera de este plan).

Reglas de dirección:

- Providers devuelven determinaciones/datos; solo AuthorizationEngine decide ALLOW/DENY.
- El Pipeline coordina, no duplica las reglas internas de cada provider.
- Universal Adapter normaliza y envía al único System Entry; no conserva registro/auth privado.
- System Runtime Python no se modifica en esta etapa y no se usa como segundo AuthorizationEngine.
- Bridge no consulta consumer, identidad, licencia o vertical para decidir.
- Contratos públicos y verticales no reciben lógica Core.

## 5. Riesgos de implementación

1. **Stubs activos:** ContextEngine DefaultResolver devuelve default/active; system-multi-tenant fabrica tenants y consumer links; AdminConsole y CapabilityManager emiten identidades/estados sintéticos. Conectarlos al pipeline crearía falsos ALLOW.
2. **Pipeline simulado:** ExecutionOrchestrator termina en ALLOW fijo y no invoca los motores actuales. Debe ser sustituido antes de abrir System Entry.
3. **Doble autorización:** AuthorizationEngine existe dentro de UniversalAdapter y AuthorizationRuntime en Python. La instancia decisora debe vivir solo en Core Pipeline; Python queda intacto hasta etapa de integración con grant.
4. **Licencia en scope incorrecto:** system-commercial/SystemLicense y Consumer Registry LicensePlan son consumer/tenant-scoped; arquitectura aprobada requiere Organization License → Workspace Entitlement.
5. **Tenant inconsistente:** TenantUniversal y system-multi-tenant vinculan tenant con identityId; la decisión final define Organization como raíz lógica. Se necesita compatibilidad/migración posterior, sin usar tenant como autoridad.
6. **No workspace/identity membership:** no hay provider ni relación persistente; strings non-empty no demuestran pertenencia.
7. **Módulos no registrados:** execution-orchestration, system-multi-tenant, system-capability-registry, system-subscription, runtime-contracts y apps/gateway carecen de package.json. Sin manifiestos/deps correctas habrá código inaccesible o integración accidental.
8. **Dependencias heredadas:** package comercial depende de system-operations/system-production; execution-orchestration contiene imports conceptuales previos. Se requiere un grafo explícito sin ciclos.
9. **Grant incompleto:** el contrato actual no liga entitlement/membership ni payload digest. No debe abrirse ejecución hasta fijar claims y validación.
10. **Exposición entre verticales:** compartir Organization/Workspace no autoriza a un consumer a leer datos de otro. Todo endpoint y acceso a datos debe usar scope Core.
11. **Gateway ambiguo:** apps/gateway es placeholder; no confundirlo con Runtime Bridge ni crear un gateway independiente por consumer.

## 6. Orden recomendado de implementación, sujeto a aprobación

1. **Aprobar este plan y congelar ownership de contratos.** Confirmar context-engine para resoluciones de identity/org/workspace/membership; system-commercial para license/entitlement; consumer-registry para consumers/auth engine; execution-orchestration para pipeline.
2. **Definir contratos Foundation internos:** referencias, resultados fail-closed y providers/resolvers en sus Core packages. Evitar cambiar contratos públicos congelados salvo decisión de compatibilidad aparte.
3. **Conectar fuentes reales:** Identity Provider externo más mapping Core; Organization/Membership Provider; Workspace/Membership Provider. Los in-memory providers solo son adaptadores de prueba y no evidencia de production.
4. **Alinear comercial y capabilities:** Organization License, Workspace Entitlement, Workspace Consumer Assignment y catálogo versionado, sin Map consumer-scoped paralelo.
5. **Definir ExecutionGrant v1 antes de emitir grants:** contrato wire compartido/versionado en runtime-contracts con license, entitlement, membership/scope, request binding y expiración. La criptografía puede ser una fase posterior según aprobación; mientras no haya firma, Runtime no considera el grant una autoridad de producción.
6. **Implementar CoreExecutionPipeline in-place:** reemplazar stubs/hardcoded ALLOW, cargar una sola instancia de AuthorizationEngine, detener en cualquier fallo, emitir grant solo después de ALLOW.
7. **Conectar el único System Entry:** evolucionar apps/gateway con composition/inyección única; hacer que Universal Adapter delegue a ese entry sin autoridad privada. No crear gateways por vertical.
8. **Agregar tests mínimos tras aprobación de implementación:** resoluciones, relaciones cross-organization, license/entitlement, orden Authorization, generación de grant y casos fail-closed.
9. **Mantener Runtime Python sin cambios en este alcance:** preparar contrato; la verificación y dispatch Runtime requieren aprobación/fase siguiente.

### Dependencia de orden detectada

La propuesta original lista CoreExecutionPipeline antes de ExecutionGrant. El pipeline puede definirse en paralelo, pero la implementación que emite grants necesita primero el contrato v1 y sus invariantes. Por eso el contrato debe aprobarse antes o como prerequisito inmediato del wiring del pipeline; no se debe improvisar el shape del grant dentro del orquestador.

## 7. Alcance de esta entrega y aprobación pendiente

Esta entrega completa únicamente la auditoría y el plan solicitados. No creó providers ni clases/interfaces, no modificó código o manifests, no ejecutó tests, no cambió certificaciones y no tocó consumers/verticales. No hubo commits ni pushes.

Aprobación solicitada antes de continuar: confirmar las ubicaciones propuestas, especialmente context-engine para Identity/Organization/Workspace/Membership; system-commercial para License/Entitlement; packages/execution-orchestration existente para el único pipeline; y apps/gateway como posible System Entry central. Tras esa aprobación se puede iniciar la fase de contratos Foundation, sin saltar a providers ni pipeline antes de completar y revisar esa fase.
