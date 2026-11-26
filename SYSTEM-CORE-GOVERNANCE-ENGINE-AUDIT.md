# System Core Governance Engine Audit

Fecha: 2026-11-02  
Alcance: auditoría técnica de solo lectura para preparar Providers, Resolvers y CoreExecutionPipeline.  
Paquetes revisados: packages/context-engine, packages/system-commercial, packages/execution-orchestration, packages/consumer-registry y packages/contracts.  
Estado: documentación y plan solamente; no se modificó código.

## 1. Resumen ejecutivo

Foundation Contracts ya define tipos e interfaces neutrales para Identity, Organization, Workspace, Membership, License, Entitlement, ExecutionRequest, ExecutionDecision y ExecutionGrant. Son contratos de compilación, no fuentes de datos ni lógica operativa.

No se encontró una fuente productiva conectada para identidades, organizaciones, workspaces, memberships, licencias organizacionales o entitlements. Los modelos del Context Engine son referencias sin persistencia; su DefaultResolver fabrica valores default/active. El Commercial package declara interfaces de ciclo de vida, pero sus licencias y cuentas están ligadas a consumer/tenant y no se halló una implementación persistente. El Consumer Registry y LicensingEngine actuales son in-memory. El ExecutionOrchestrator existente hace validaciones estructurales y contiene una ruta simulada que retorna ALLOW.

Por lo tanto, la ruta solicitada no puede implementarse de forma productiva conectando directamente esos componentes. Primero hay que seleccionar las fuentes de verdad, cerrar vacíos contractuales y reemplazar el ALLOW simulado. La única decisión de permisos sigue siendo responsabilidad del AuthorizationEngine TypeScript del Core; Runtime no debe reautorizar.

## 2. Matriz de componentes

| Componente | Qué existe | Reutilizable | Simulado/incompleto | Evolución o reemplazo requerido | Dependencias y riesgos |
|---|---|---|---|---|---|
| Identity Provider | IdentityUniversal y ContextIdentity; contratos Foundation IdentityProvider/IdentityResolver | Referencias y contrato neutral como shape | IdentityUniversal no autentica ni persiste; factory establece status/source por defecto. DefaultResolver responde con identity default y active | Conectar fuente de autenticación confiable, mapear issuer/subject a referencia Core y consultar estado; no aceptar consumerId como identidad | Context Engine depende de contracts. Riesgo de identidad falsa si entran defaults o referencias del request sin autenticación verificable |
| Organization Provider | OrganizationContext; contrato Foundation OrganizationProvider | Context model como referencia inicial; provider contract | No hay fuente, lifecycle, ownership store ni resolución real | Provider Core con lookup autoritativo, estado, propietario y jerarquía; resolver debe validar organización contra membership | Debe ser raíz lógica de aislamiento y titular de licencia. CommercialAccount/SystemLicense todavía no la identifican |
| Workspace Provider | WorkspaceContext; contrato Foundation WorkspaceProvider | WorkspaceReference y asociación workspace→organization | No hay creación, persistencia, asignación de consumer ni validación real de parent | Provider que obtiene workspace y estado; validar que organization_reference coincida con la organización resuelta | Workspace no puede confiar en parent enviado por el usuario. No hay assignment Workspace→Consumer |
| Membership Resolver | Contratos Foundation Membership/MembershipResolver | Modelo inicial de membership y resolución por identity/org/workspace | No hay modelo/provider/roles persistidos en los paquetes revisados | Definir organization vs workspace membership, rol scoped, expiración, suspensión/revocación y herencia explícita | No existe Role/Policy catalog. Un role_reference sin fuente/policy no prueba autorización |
| License Provider | LicensePlan/LicensingEngine y SystemLicense/LicenseManager | Tipos comerciales generales y ciclo de vida como referencia futura | LicensingEngine guarda Map por consumerId. SystemLicense/CommercialAccount usan consumerId y tenantId. LicenseManager es interfaz; no se encontró backend productivo | Evolucionar system-commercial a Organization License y un único provider. Retirar Map como fuente de verdad; mantener solo una evaluación pura si se aprueba | No hay titular Organization, persistencia ni reglas de precedencia cuando hay varias licencias |
| Entitlement Resolver | Contrato Foundation Entitlement/EntitlementResolver; arrays de capabilities en planes | Entitlement como shape workspace/capability/license | No hay asignaciones por workspace ni resolución de vigencia/límites | Resolver entitlement vigente subordinado a licencia de la misma organización; verificar alcance/cuotas y revocación | No hay límites de consumo/metering ni asignación workspace persistente |
| Consumer Registry / capability | ConsumerUniversal, bootstrap, DefaultConsumerRegistry y AuthorizationEngine | Registry de consumidores, estado y declaración de capabilities | Registry en memoria; validación estructural. Bootstrap contiene consumer Business. Capabilities son strings declarativos, no catálogo/versionado ni asignación a workspace | Mantener su ownership de consumers; AuthorizationEngine es autoridad única solo tras evolucionar sus entradas y reglas. Añadir/definir asignación de consumer al workspace como relación Core | El engine actual solo consulta consumer, objetos no vacíos y capability declarada; no valida membership, action, licencia ni entitlement |
| CoreExecutionPipeline | ExecutionRequest/Context/Result, Validator, Coordinator y ExecutionOrchestrator legacy | Directorio y patrón de coordinación podrían evolucionar in-place | Directorio sin package.json; imports a policy-runtime, context-engine, capability-runtime y authorization-foundation no presentes en ese directorio; respuesta final simulada ALLOW | Sustituir camino simulado, usar contratos Foundation y providers inyectados, invocar AuthorizationEngine una vez y fallar cerrado | No es paquete registrado en workspace. Manifest/dependencias y compatibilidad del modelo legacy requieren aprobación antes de implementación |
| ExecutionGrant | Contrato Foundation v1 | Referencias base de request, identidad, org, workspace, consumer, capability, license y entitlement | Sin firma, issuer/audience técnico, nonce, digest, policy version ni referencia/version de membership/assignment | Alinear contrato firmado con Authority Decision antes de emitir grants utilizables; sin firma no hay dispatch confiable a Runtime | Riesgo crítico de aceptar un grant forjable o no vinculado a la decisión/payload |

## 3. Hallazgos por componente

### Identity Provider

**Fuente real:** no existe en los paquetes revisados. Context Engine se declara reference-only, sin auth state ni persistencia. IdentityUniversal representa datos estructurales y su factory completa status/source por defecto. DefaultResolver devuelve una identidad literal default/active.

**Resolución prevista:** un proveedor de autenticación confiable verifica la credencial fuera del IdentityResolver y entrega issuer/subject ya autenticados. IdentityResolver usa esa pareja para obtener una referencia interna global; IdentityProvider consulta estado y metadatos mínimos de esa referencia. El contrato Foundation actual permite representar provider_reference y subject_reference, pero no modela una prueba de autenticación, sesión, issuer audience ni estado de credencial.

**Falta:** seleccionar/integrar autenticación, almacén de mapeo issuer-subject, reglas de colisión y revocación, lifecycle de identidad y un límite de confianza entre System Entry y ExecutionRequest. El caller no debe poder convertir un string identity_reference en identidad autenticada.

### Organization Provider

**Fuente real:** no existe Organization store/provider. OrganizationContext es un objeto de contexto. TenantUniversal está ligado a identityId y no equivale a Organization bajo la decisión Foundation.

**Licencia:** no hay relación actual Organization→License. CommercialAccount vincula tenantId y consumerId; SystemLicense vincula consumerId y planId. Esos modelos no representan el ownership aprobado de Organization License.

**Falta:** onboarding y administración de Organizations bajo Core, estado/jerarquía, owner_reference verificable y mapping técnico de tenant partition. License Provider debe resolver desde organization_reference, no inferir organización desde consumer o tenant heredado.

### Workspace Provider

**Creación:** no se encontró operación de creación ni persistencia. WorkspaceContext solo contiene workspaceId, organizationId, type y status.

**Consumers:** Consumer Registry es global/in-memory; no modela instalación o asignación Consumer→Workspace. Declarar una capability no significa que un consumer esté habilitado en ese workspace.

**Pertenencia:** WorkspaceProvider debe devolver el parent organization y estado. El pipeline compara ese parent con la Organization resuelta; cualquier mismatch, ausencia o status no operativo produce DENY. Parent no se toma de una copia suministrada por el request.

### Membership Resolver

No existe relación Identity→Organization/Workspace operativa. Membership Foundation contiene organization_reference, role_reference, estado, vigencia opcional y workspace_reference opcional. Ese campo opcional no define por sí solo si es organization membership, workspace membership o herencia.

Antes de implementar, decidir si se mantienen dos scopes explícitos o un modelo único con scope discriminado. El resolver debe comprobar status activo, vigencia temporal, identidad, organization y workspace exactos. Hace falta definir de dónde se obtienen role_reference y sus reglas; los roles no reemplazan entitlement/capability ni la decisión del AuthorizationEngine.

### License Provider

LicensingEngine evalúa un LicensePlan in-memory por consumerId y capabilities string. SystemLicense/CommercialAccount modelan licencia/comercial por consumer y tenant. LicenseManager declara emitir/renovar/suspender, pero no es una implementación persistente. No hay Organization License provider ni reglas de licencias múltiples.

Para alinear con Foundation, se requiere una proyección comercial de Organization License con estado y vigencia. El LicenseProvider existente de contracts solo consulta licencias; no devuelve LicenseDecision ni define selección/prioridad. La evaluación debe fallar cerrada ante ausencia, expiración, suspensión, conflicto de titular o error del provider.

### Entitlement Resolver

No hay asignaciones Workspace Entitlement. El contrato actual relaciona workspace, capability, license y limits, pero no hay provider ni lifecycle. El resolver debe confirmar que el entitlement está vigente y activo, que su licencia está activa y pertenece a la Organization del Workspace, y que límites disponibles permiten la operación. No existe sistema de metering; por tanto no se puede afirmar cumplimiento de cuotas solo por leer limits.

La capability debe existir en la declaración registrada/versionada del consumer y estar habilitada por entitlement. El registry actual declara capabilities como strings sin versión semántica o asignación workspace.

### CoreExecutionPipeline

El ExecutionRequest Foundation incluye identity_reference, organization_reference y workspace_reference. Si se recibe del cliente, son selectores no confiables, no prueba de que el principal puede actuar sobre ellos. Deben validarse con identidad autenticada y Providers/Membership. No hay contrato de sesión/principal autenticado en los cinco paquetes revisados.

ExecutionOrchestrator legacy valida presencia de campos, consulta valores sin providers operativos y retorna ALLOW desde un método señalado como simulación. También importa módulos que no existen dentro de packages/execution-orchestration. No debe invocarse ni considerarse evidencia de permiso.

AuthorizationEngine TypeScript existente consulta DefaultConsumerRegistry, valida que context e identity no estén vacíos y compara capability declarada. No vincula Membership, organization/workspace scope, action, Organization License o Entitlement. Puede permanecer como autoridad única tras evolucionar su input/policy; el pipeline no debe implementar una segunda decisión.

El ExecutionGrant Foundation es un DTO de datos. Su decision está tipada como ALLOW, pero el contrato no contiene firma ni todos los bindings requeridos por Authority Decision. No se debe enviar a Runtime ni tratar como autorización verificable.

## 4. Dependencias y ciclos potenciales

- packages/contracts es el leaf adecuado para tipos neutrales; no debe importar providers ni servicios.
- context-engine y consumer-registry ya declaran dependencia en contracts.
- system-commercial no declara dependencia en contracts; su adaptación futura requerirá una dependencia explícita o un adapter ubicado en el composition layer.
- packages/execution-orchestration no tiene package.json y sus imports a módulos hermanos no están resueltos. No es actualmente un workspace package utilizable como dependencia normal.
- Dirección recomendada: CoreExecutionPipeline → contracts + context-engine + system-commercial + consumer-registry. Ninguno de esos owners debe importar execution-orchestration; contracts no debe importar a ninguno.
- Un riesgo de ciclo aparece si providers comerciales importan el pipeline o si consumer-registry importa entidades de organización/workspace. La composición debe estar arriba de los providers.

## 5. Respuestas de arquitectura solicitadas

1. **Identity:** no hay fuente real. Resolver identity_reference desde issuer/subject autenticado y una autoridad Core; falta proveedor de autenticación y mapping persistente.
2. **Organization:** actualmente solo contexto; no existe administración autoritativa. Core debe administrarla y ser raíz de aislamiento/titular de licencia.
3. **Workspace:** solo modelo estructural; no hay creación/assignment/validación. Core lo administra, valida parent org y habilita consumers mediante assignment explícito.
4. **Membership:** no hay implementación. Debe validar Identity→Organization y scope Workspace mediante membership activa y vigente; fuente de roles y reglas faltan.
5. **License:** hoy existen modelos consumer/tenant scoped e in-memory, no Organization License productiva. Entitlements por workspace no existen.
6. **Entitlement:** solo hay contrato; la capability llega a estar disponible cuando el consumer está registrado/asignado al workspace, la licencia de organización la cubre, y el entitlement vigente la habilita.
7. **Pipeline:** existe un prototipo legacy simulado, no una ruta operativa. La ubicación candidata es evolucionar packages/execution-orchestration in-place, condicionado a resolver su status de paquete y reemplazar la simulación.

## 6. Bloqueos antes de implementación

- Proveedor de autenticación y límite de confianza del System Entry no seleccionados.
- Providers persistentes para Organization, Workspace y Membership inexistentes.
- Modelo/scope de Membership y catálogo/policy de roles no resueltos.
- Organization License/Entitlement no existen como estado operativo; precedencia, cuotas y revocación pendientes.
- Workspace Consumer Assignment y capability versioning no están modelados.
- AuthorizationEngine actual no representa la policy completa aunque conserva el rol de autoridad.
- CoreExecutionPipeline no está registrado como paquete y el legacy contiene imports ausentes/simulación.
- ExecutionGrant no está firmado ni completamente ligado; no puede cruzar aún el boundary de Runtime.
- El documento de Foundation Architecture Decision marca varias cardinalidades y detalles como listos para aprobación final; el archivo no debe tratarse como prueba de que esos detalles recibieron aprobación del usuario.

## 7. Validación de límites

- System Core es la única autoridad decisora; AuthorizationEngine TypeScript debe ejecutar una sola decisión por request.
- Runtime no decide permisos; su responsabilidad futura empieza con verificación del grant firmado y ejecución.
- Runtime Bridge permanece transporte neutral.
- Legal, Medical, Business, One y otras verticales permanecen consumers; no reciben providers ni autorización duplicada.
- System AI puede consumir conocimiento/eventos expuestos por Core bajo su propio scope y auditoría; no accede directamente a fuentes ni autoriza.
- Esta auditoría no implementa ni cambia esos componentes.
