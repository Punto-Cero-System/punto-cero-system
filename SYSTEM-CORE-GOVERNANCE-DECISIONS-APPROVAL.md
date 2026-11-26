# System Core Governance Decisions Approval

Fecha: 2026-11-02  
Estado: decisiones arquitectónicas aprobadas para iniciar Fase 2B — Core Governance Implementation.  
Alcance: cierre de gates de gobierno. Este documento establece reglas de arquitectura; no implementa código, proveedores, migraciones ni runtime.

## Autoridad y precedencia

Este documento cierra las decisiones que los diseños anteriores identificaban como propuestas o pendientes. En caso de conflicto conceptual, prevalecen estas decisiones. Los documentos base siguen aportando contexto y auditoría; no se declara que sus modelos estén implementados ni que exista un provider productivo.

La aprobación cubre el modelo de autoridad y los límites descritos aquí. Las elecciones de productos externos, bases de datos, contratos comerciales y configuración de despliegue se harán en la implementación sin transferir autoridad fuera de System Core.

## 1. Identity Authority

### Decisión

System Core es la autoridad única del registro y significado de Identity global. Los proveedores externos autentican a personas, servicios y agentes; no crean la identidad de dominio de Punto Cero ni deciden su relación con organizaciones.

- Una Identity es un principal global estable: persona, servicio/integración o agente no humano.
- Core resuelve una identidad interna a partir de issuer y subject verificados por una frontera de autenticación confiable. También valida issuer/audience, vigencia, estado y mapping.
- identity_reference es un identificador, no una credencial. Un valor enviado por el cliente solo expresa qué identidad solicita usar; el principal autenticado de la sesión debe coincidir con el mapping Core.
- No se usa consumer_reference como identity_reference. Un consumer identifica una aplicación; una identity identifica a quien actúa.
- Core conserva la referencia estable, tipo/estado del principal y mapping de autenticación mínimo necesario. Contraseñas, secretos y credenciales permanecen en el proveedor de autenticación.
- La identidad no tiene una organización fija. Pertenece a organizaciones mediante memberships de Core, potencialmente muchas a muchas.
- La falta de mapping inequívoco, una identidad inactiva o una prueba de autenticación no verificable termina en DENY/no grant.

### Relación con Organization

Core gobierna la relación mediante una OrganizationMembership vigente. Issuer/subject autenticado prueba quién controla la sesión; no prueba pertenencia a una organización. La pertenencia se consulta en Core y queda ligada a su estado, vigencia, roles y scope.

## 2. Organization Model

### Decisión

Organization es la raíz lógica principal de aislamiento y el propietario de la Organization License. Cada recurso de cliente queda asociado a organization_reference; los datos de workspace incluyen además workspace_reference.

- Core crea y gobierna el ciclo de vida de organizaciones mediante onboarding y APIs centrales auditadas.
- Una Identity puede pertenecer a varias Organizations mediante memberships. Crear una organización no concede privilegio global; el owner inicial recibe una membership administrativa scoped.
- Una Organization contiene cero o más Workspaces; cada Workspace pertenece exactamente a una Organization.
- Jerarquías padre/hija son explícitas. No heredan membresías, licencias, entitlements ni datos salvo asignación/policy expresa de Core.
- La licencia comercial pertenece a Organization, no a Identity, Workspace o Consumer.
- Organización cliente no es propietaria global de Punto Cero ni puede emitir grants globales o administrar otras organizaciones.

### Tenant

Tenant deja de ser entidad de negocio, sujeto de membership o autoridad. Si una base o infraestructura requiere partición, tenant_reference es una clave técnica administrada por Core y resuelta desde Organization. El mapping lógico inicial es uno a uno entre Organization y tenant_reference. La infraestructura puede dividir una organización en varios shards o regiones físicos, pero esa partición técnica no crea tenants de negocio ni relaciones de acceso nuevas. Ningún tenant_reference del request decide autorización.

## 3. Workspace Model

### Decisión

Workspace es el ámbito operativo subordinado a una Organization. Define scope de acceso, instalación de consumers, entitlements y datos; no es sinónimo de usuario, licencia o vertical.

- Core crea el Workspace, comprueba la Organization padre, estado, cuotas y auditoría.
- Un administrador de Organization puede solicitar crear/configurar workspaces solo mediante APIs Core y dentro del alcance delegado. Core ejecuta y valida el cambio.
- Un Workspace puede operar varios consumers; un consumer global puede instalarse en varios workspaces.
- Consumer habilitado requiere un Workspace Consumer Assignment explícito, vigente y ligado a una versión aprobada del consumer. No existe habilitación implícita por estar registrado globalmente.
- Un entitlement activo habilita un subconjunto de capabilities dentro del workspace, siempre limitado por la licencia de su Organization.
- La OrganizationMembership por sí sola no abre todos los workspaces. Se requiere WorkspaceMembership explícita; no hay herencia implícita.
- Workspace fuera de la Organization resuelta, cerrado o no verificable produce DENY.

La relación aprobada queda así:

Organization  
└── Workspace  
    └── Workspace Consumer Assignment  
        └── Consumer version  
            └── Capabilities declaradas y autorizables

La instalación del consumer, el entitlement y la autorización son relaciones separadas; ninguna sustituye a las otras.

## 4. Membership Model

### Decisión

Membership prueba afiliación y scope de participación; no es la decisión de autorización. Se distinguen dos scopes explícitos:

1. **OrganizationMembership:** vincula identity_reference con organization_reference y permite participar en esa organización.
2. **WorkspaceMembership:** vincula la identidad con organization_reference y workspace_reference para acceso a ese workspace. Requiere que el workspace pertenezca a esa organización y que exista una OrganizationMembership activa.

No se infiere acceso a todos los workspaces desde la membresía organizacional.

### Roles, estados y permisos de pertenencia

- Los roles se asignan con scope de Organization o Workspace mediante referencias del catálogo gobernado por Core. No son atributos globales de Identity.
- Puede haber múltiples asignaciones de rol scoped. Un rol puede habilitar acciones administrativas limitadas, pero el Core AuthorizationEngine todavía decide cada acción.
- Estados: invited/pending, active, suspended, revoked y expired. Las relaciones tienen valid_from/valid_until, actor/provenance, timestamps y auditoría.
- Core define roles globales y políticas permitidas; administradores delegados solo pueden gestionar miembros/workspaces dentro de sus permisos.
- Suspender o revocar membership impide grants nuevos inmediatamente una vez aplicada la actualización de estado en Core.
- Membership no confiere capabilities de producto y no elude licencia, entitlement, consumer assignment, policy o aislamiento.

### Límite explícito

Membership ≠ Authorization. Membership responde “¿qué relación vigente tiene este principal con esta organización/workspace?”. Authorization responde “¿puede este principal ejecutar esta acción concreta con este consumer, capability, contexto y policy?”. La segunda respuesta la emite exclusivamente AuthorizationEngine TypeScript/Core.

El contrato Foundation actual Membership contiene workspace_reference opcional y un role_reference singular, pero no discrimina los scopes aprobados ni modela asignaciones múltiples de rol. Debe alinearse antes de implementar el resolver; hasta entonces no puede interpretarse como especificación completa.

## 5. Licensing Model

### Decisión

La autoridad efectiva sigue la jerarquía:

Organization License  
↓ alcance comercial y límites máximos  
Workspace Entitlement  
↓ subconjunto asignado explícitamente  
Capability Access  
↓ elegibilidad técnica del consumer  
AuthorizationEngine  
↓ permiso por principal, acción y contexto

La capability solo puede llegar a ejecución si todas las precondiciones de elegibilidad se cumplen y AuthorizationEngine decide ALLOW.

### Herencia, límites y cuotas

- No hay herencia automática de capabilities a workspaces. Core provisiona Workspace Entitlements explícitos.
- Un entitlement solo puede reducir o distribuir lo cubierto por una Organization License; nunca sumar productos/capabilities o ampliar límites.
- Organization puede tener varias licencias o bundles solo con scope comercial explícito. Core resuelve por producto, mercado, vigencia y términos; no suma derechos ambiguamente. Cada entitlement referencia la licencia concreta que lo respalda. Conflicto o precedencia indeterminada: DENY.
- Límites de Organization son topes globales. Entitlements asignan presupuestos a workspaces; la suma de asignaciones no supera el límite contractual.
- Cuotas consumibles requieren medición/reserva consistente e idempotente. Si el límite no puede verificarse/reservarse para una acción que consume cuota, no se emite grant.
- Licencia y entitlement tienen estado, vigencia y fuente/provenance. Grant vence a la primera expiración entre sesión, membership, license, entitlement y TTL máximo de Core.
- Suspender, expirar o revocar Organization License deshabilita sus entitlements descendientes para nuevas decisiones. Entitlement también puede suspenderse/revocarse individualmente sin ampliar la licencia.
- Eventos comerciales pueden originar cambios, pero solo Core valida y proyecta estado de ejecución. Ningún consumer/vertical asigna o modifica licencias.

### Consumer Capability Access

La elegibilidad para solicitar una capability requiere simultáneamente:

1. Organization License vigente que cubre producto/capability y mercado aplicables.
2. Workspace Entitlement vigente que referencia esa licencia y asigna la capability.
3. Workspace Consumer Assignment activo para la versión del consumer.
4. Consumer registrado y activo, con declaración compatible de la capability.
5. Capability canónica vigente en el catálogo Core.
6. Principal con memberships/scope vigentes.
7. Decisión ALLOW de AuthorizationEngine para action y contexto.

Cualquier ausente, vencido, revocado, ambiguo o desconocido falla cerrado.

## 6. Consumer Model

Consumer representa una aplicación/sistema consumidor registrado globalmente: Punto Cero Legal, Medical, Business, One y futuros sistemas. No representa al usuario que la utiliza ni a la organización cliente.

- El Consumer declara capabilities que su versión puede solicitar; la declaración es una afirmación técnica, no autorización.
- Core valida y gobierna identidad, estado, versión, namespace, catálogo y compatibilidad de la declaración.
- Workspace Consumer Assignment instala/habilita una versión del consumer en un workspace y es revocable.
- Consumer no crea usuarios globales, organizations, memberships, licenses, entitlements, policy ni ExecutionGrants.
- Consumer no decide permisos. Puede solicitar operaciones; solo System Core responde con una decisión global.
- Los datos de dominio y la lógica funcional permanecen en cada vertical. Core comparte gobierno y contratos, no implementaciones verticales.

## 7. Authorization Authority

### Decisión

AuthorizationEngine TypeScript alojado en System Core es la única autoridad de decisión. Se invoca una sola vez por solicitud completa, recibe evidencia resuelta y emite la decisión final ALLOW/DENY. El pipeline coordina y no replica policy.

La decisión considera el principal autenticado, identidad y memberships, Organization, Workspace, estado/contexto, consumer y versión/assignment, capability y versión, acción, license, entitlement, límites y policy version. Los Providers resuelven hechos y elegibilidad; no emiten permisos alternativos.

Una etapa previa incompleta o negativa impide emitir grant y no se convierte en ALLOW. Error, UNKNOWN, timeout no verificable o información contradictoria terminan en DENY/no grant.

### Runtime

Runtime no autoriza, no interpreta roles para decidir policy, no resuelve memberships, no asigna licenses/entitlements y no modifica capabilities. Solo verifica firma, issuer/audience, expiración, integridad/binding, revocación/replay del grant; después ejecuta la instrucción permitida y registra el resultado. La verificación criptográfica/mecánica no es una segunda autorización.

Runtime Bridge permanece transporte neutral e interpreta el envelope como transporte, no como policy.

## 8. ExecutionGrant Model

### Emisión

Solo un servicio firmante de System Core puede emitir ExecutionGrant y únicamente después de:

1. resolver principal y scope real;
2. validar membership, license, entitlement, assignment y capability;
3. recibir ALLOW del AuthorizationEngine;
4. registrar decisión y correlación de auditoría;
5. firmar claims canónicos con clave controlada por Core.

### Binding obligatorio

El grant liga una única ejecución a:

- grant_id, request_id, contract_version, issuer=System Core y audience=System Runtime;
- identity_reference y evidencia/versiones de OrganizationMembership y WorkspaceMembership;
- organization_reference y workspace_reference; tenant_reference técnico opcional, resuelto por Core;
- consumer_reference, versión y Workspace Consumer Assignment;
- capability_reference, versión y action;
- license_reference y entitlement_reference(s) concretos;
- decision=ALLOW y policy_version;
- issued_at, expires_at, key_id y firma;
- nonce anti-replay y digest del request/payload.

No se aceptan grants editables, sin firma, con audience distinta o sin binding al payload. El contrato Foundation ExecutionGrant actual no contiene firma, audience, membership/assignment, capability/policy version, nonce ni digest; debe evolucionar/versionarse antes del envío a Runtime.

### Validación y ciclo de vida

- Core emite; el Runtime verifier valida mecánicamente; Bridge transporta intacto. Las verticales no firman ni modifican.
- El grant es de corta duración, una ejecución, una acción, un workspace y un payload concreto. Cambios requieren una nueva solicitud y decisión.
- Runtime rechaza grant vencido, alterado, de issuer/audience no permitido, revocado, repetido o incompatible con la versión de contrato.
- Core puede revocar grants. Para invalidación urgente mantiene estado/feed de revocación firmado consumible por Runtime; Runtime solo comprueba grant_id/versión revocados, sin recalcular permisos. Si el estado de revocación excede el máximo de frescura acordado, Runtime falla cerrado.
- El TTL corto limita exposición entre emisión y expiración. Renovar nunca extiende un grant existente: requiere una nueva decisión Core.

## 9. Execution Pipeline Authority

### Flujo oficial

Request autenticado  
↓  
Identity Resolution  
↓  
Organization Resolution  
↓  
Workspace Resolution  
↓  
Membership Validation  
↓  
License Evaluation  
↓  
Entitlement Evaluation  
↓  
Consumer Assignment + Capability Resolution  
↓  
Authorization Decision — AuthorizationEngine TypeScript/Core, única decisión  
↓  
ExecutionGrant — emitido y firmado por Core tras ALLOW  
↓  
Runtime — valida grant, ejecuta y registra

System Entry autentica la solicitud. identity_reference, organization_reference y workspace_reference recibidos del cliente son selectores no confiables y se cotejan con el principal autenticado y los Providers. No se aceptan como evidencia por estar presentes.

Pipeline es el único coordinador de la ruta. La ubicación aprobada para evolucionar el código existente es packages/execution-orchestration, reemplazando el flujo simulado in-place; no se crea un pipeline/gateway paralelo. Su manifest y dependencias tendrán que quedar registrados en el workspace durante Fase 2B. Debe existir un solo System Entry/Composition Root Core; las verticales y Universal Adapter no mantienen instancias privadas decisoras.

Toda ausencia, mismatch de organization/workspace, membership inactiva, licencia/entitlement inválido, assignment/capability incompatible, DENY/UNKNOWN, error de provider, error de auditoría o firma fallida produce no grant y no dispatch.

## 10. System AI Relationship

System AI puede conocer el estado y evolución del ecosistema mediante consultas, eventos y vistas publicadas por Core y autorizadas para su principal/scope. Puede analizar, explicar, recomendar, resumir dependencias y ayudar a planificar cambios.

System AI no reemplaza Identity, Membership, License, Entitlement, AuthorizationEngine o ExecutionGrant Issuer; no accede directamente a stores verticales ni cruza organizations/workspaces por su conocimiento del sistema. Sus propuestas de cambio se envían a APIs Core, donde se validan policy, permisos, impacto y aprobación humana requerida. Si un agente inicia una acción, utiliza identidad no humana/delegación explícita y el mismo pipeline.

## DECISIONES APROBADAS

1. Identity es global y Core-owned; proveedores externos autentican, Core resuelve identidad y relaciones.
2. Organization es raíz lógica de aislamiento y propietaria de Organization License.
3. Workspace pertenece a una Organization; el acceso y habilitación de consumers/capabilities requieren asignaciones explícitas y revocables.
4. Tenant no es entidad comercial paralela; tenant_reference es partición técnica gestionada por Core.
5. Memberships son scoped por Organization o Workspace, con estados, vigencia y roles Core-managed. Membership ≠ Authorization.
6. Roles informan acciones administrativas/policy; no sustituyen capabilities, entitlements ni autorización por acción.
7. Organization License → Workspace Entitlement → capability elegible; entitlement no amplía licencia; sin herencia automática.
8. Consumer es aplicación global que declara capabilities; Consumer no decide permisos.
9. AuthorizationEngine TypeScript/Core es la única autoridad de decisión; providers aportan hechos y precondiciones.
10. Core emite y firma grants solo después de ALLOW y auditoría. Runtime valida el grant, ejecuta y registra; no autoriza. Bridge solo transporta.
11. System AI observa, analiza y recomienda bajo autorización Core; no es autoridad global ni bypass.
12. La ruta oficial usa un único System Entry y un CoreExecutionPipeline; no se crean gateways por vertical.

## BLOQUEOS ELIMINADOS

Quedan cerrados los gates de decisión arquitectónica para:

- la autoridad de Identity y la relación Identity→Organization;
- Organization/Tenant y aislamiento lógico;
- propiedad de licencias y el alcance de entitlements;
- membership, roles y diferencia respecto de Authorization;
- asignación de consumers/capabilities por workspace;
- autoridad única de autorización y frontera Runtime/Bridge;
- emisor, verificador, binding y ciclo de vida del ExecutionGrant;
- flujo oficial y ubicación lógica del CoreExecutionPipeline.

### Preparación de Fase 2B

Puede comenzar la implementación de componentes Core en el orden siguiente, sin modificar consumidores ni Runtime:

1. Identity Provider y autenticación/mapping real.
2. Organization Provider y onboarding/ownership.
3. Workspace Provider y asignación de consumers.
4. Membership Resolver y roles/scopes.
5. License Provider basado en Organization License.
6. Entitlement Resolver, límites y cuotas.
7. Evolución de AuthorizationEngine TypeScript como única autoridad.
8. CoreExecutionPipeline y reemplazo de la ruta ALLOW simulada.
9. ExecutionGrant versionado, signer y auditoría.
10. Integración Runtime posterior, solo cuando el verifier pueda validar el grant.

### Dependencias operativas que aún deben resolverse

La aprobación elimina ambigüedad de arquitectura; no crea fuentes reales ni proveedores por sí sola. Antes de cada implementación productiva se deben seleccionar/configurar el proveedor de autenticación, almacenamiento para entidades/memberships, sistema comercial fuente de licencias, catálogo/versionado de capabilities, mecanismo de cuotas/metering y custodia de claves. La ausencia de esos recursos no autoriza sustituirlos por valores default o providers simulados. El contrato Foundation Membership y ExecutionGrant también requiere evolución antes de ser una base suficiente para resolver scopes o enviar grants.

## SIGUIENTE PASO

Preparar FASE 2B — Core Governance Implementation usando el orden anterior. El primer incremento debe entregar providers/resolvers Core conectados a fuentes reales y dejar definido cómo validarlos; el CoreExecutionPipeline se integra después de comprobar esas fuentes y la evolución contractual. No enviar grants a Runtime hasta que la firma, binding, revocación y verificación estén implementados y validados.

## Confirmación de alcance

No se implementó código.  
Solo se cerraron decisiones arquitectónicas.  
No se modificaron paquetes.  
No se modificaron verticales.  
No se modificó Runtime.  
No se modificó System AI.  
No hubo commits ni pushes.

