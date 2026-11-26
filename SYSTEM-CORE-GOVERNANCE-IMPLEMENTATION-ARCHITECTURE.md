# System Core Governance Implementation Architecture

Fecha: 2026-11-02  
Fase: 2B — preparación estructural antes de implementación  
Estado: arquitectura de ubicación recomendada. Documento solamente; no crea ni modifica código.

## Alcance de auditoría y fuentes

Se revisaron packages/contracts, packages/context-engine, packages/system-commercial, packages/consumer-registry, packages/execution-orchestration, packages/system-runtime y packages/universal-adapter, además de los documentos de decisión, auditoría, plan y reporte de Foundation Contracts.

La ruta solicitada docs/governance/SYSTEM-CORE-GOVERNANCE-DECISIONS-APPROVAL.md no existe en el repositorio. La aprobación arquitectónica sí existe en el archivo raíz SYSTEM-CORE-GOVERNANCE-DECISIONS-APPROVAL.md; se leyó allí y no se movió ni copió.

## Resumen ejecutivo

La implementación debe evolucionar los paquetes existentes, sin crear otro sistema de gobierno:

- Context Engine es el owner Core de resolución de Identity, Organization, Workspace y Membership.
- System Commercial es el owner de Organization License y Workspace Entitlement.
- Consumer Registry mantiene el registro de consumers y el único AuthorizationEngine TypeScript, que debe evolucionar.
- El directorio existente execution-orchestration aloja CoreExecutionPipeline y ExecutionGrantIssuer. Debe registrarse como paquete antes de ser dependencia; no se crea otro pipeline.
- Foundation Contracts contiene tipos y ports neutrales, no implementaciones.
- System Runtime Python queda como ejecutor/verificador futuro; su AuthorizationRuntime actual no participa en la ruta de grants.
- Universal Adapter queda como frontera de consumer/transporte hacia el System Entry; no instancia autoridad Core ni salta el pipeline.

La arquitectura de dominio está aprobada. No se encontró aún una fuente real de autenticación, identidad, organización, workspace, membership, licencia o entitlement. Tampoco hay firma/verificador de ExecutionGrant productivo.

## 1. Auditoría de paquetes existentes

| Paquete | Propósito actual | Reutilizable | Debe evolucionar | No debe recibir |
|---|---|---|---|---|
| packages/contracts | Contratos públicos y Foundation types/ports | Identity/Organization/Workspace/Membership/License/Entitlement/ExecutionRequest/Grant interfaces | Membership necesita scope discriminado y roles scoped; ExecutionGrant necesita firma, audiencia, versiones, evidence bindings, nonce y payload binding antes de Runtime | Stores, persistencia, reglas de autorización, providers concretos o lógica comercial |
| packages/context-engine | Referencias/contexto de Identity, Organization, Workspace, Tenant y resolver | Modelos conceptuales de contexto y dependencia actual en contracts | Providers Core de Identity/Organization/Workspace; IdentityResolver y MembershipResolver. Eliminar defaults de cualquier ruta operativa | Licensing/Entitlement, registro de consumers, decisión final de capability/action o emisión de grants |
| packages/system-commercial | Planes, cuentas, licencias y contratos de servicios comerciales | Modelos de plan/cuenta y lifecycle como punto de evolución | Organization License, LicenseProvider y EntitlementResolver bajo ownership comercial Core; alineación de tenantId/consumerId a organization_reference | Identity/Workspace ownership, Consumer Registry, AuthorizationEngine o pipeline |
| packages/consumer-registry | Registry declarativo de consumers, versiones/status/capabilities y autorización TS | ConsumerUniversal, registry API y AuthorizationEngine TypeScript como único motor decisor | Persistencia/registry cuando se apruebe; Engine debe aceptar contexto Core resuelto y evaluar action/policy completa. Assignment Consumer→Workspace es relación Core, no se infiere del registry global | Identity Provider, Organization/Workspace/Membership providers o License/Entitlement source of truth. LicensingEngine Map no puede seguir siendo autoridad |
| packages/execution-orchestration | Directorio legacy con ExecutionRequest/Context/Result, Validator, Coordinator y Orchestrator | Ubicación del pipeline existente a evolucionar in-place | Registrar el paquete, reemplazar camino simulado, retirar imports no resueltos y alinear modelos con Foundation contracts | Providers propietarios, un AuthorizationEngine duplicado, stores de licencias o gateways por consumer |
| packages/system-runtime | Runtime Python: Gateway interno, Consumer/Identity/Context/Authorization/Capability y audit components | Ejecución y registro; futuro verificador de integridad del grant | Separar de la decisión Core cuando procese ExecutionGrant; futuro verifier valida firma/audience/expiración/binding/replay y luego ejecuta | Provisioning de Identity/Organization/Workspace/Membership/Licenses, Authorization policy Core o emisión/firma de grants |
| packages/universal-adapter | Adaptación de request de consumer y transporte HTTP al Runtime Bridge | Normalización/map de contratos y cliente de transporte, sujetos al límite aprobado | El flujo debe llamar al único System Entry con request; no al Bridge antes de Core. No debe crear registry/AuthEngine privado | Providers, decisión de autorización, licensing, pipeline o ExecutionGrant Issuer |

### Hallazgos estructurales

- packages/context-engine tiene manifest y dependencia en packages/contracts, pero no provider persistente. DefaultResolver entrega valores default/active y no es reutilizable como autoridad.
- packages/system-commercial tiene manifest, pero sus modelos actuales asocian licencia/cuenta a consumerId y tenantId; sus managers son interfaces sin provider persistente y no dependen hoy de Foundation Contracts.
- packages/consumer-registry tiene manifest y depende de contracts. DefaultConsumerRegistry y LicensingEngine son in-memory. AuthorizationEngine existe en src/authorization/ y consulta ese registry; su lógica actual solo valida presencia de identidad/contexto y capability declarada.
- packages/execution-orchestration no tiene package.json y no es paquete pnpm registrado. ExecutionOrchestrator importa subdirectorios que no existen en esa ubicación y su ruta final simula ALLOW.
- packages/system-runtime es Python, no tiene package.json y mantiene AuthorizationRuntime que emite outcomes de autorización. Esto contradice el límite aprobado si participa en la ruta de ExecutionGrant; debe excluirse de la nueva ruta decisora.
- UniversalAdapter crea su propio DefaultConsumerRegistry y AuthorizationEngine, mapea consumerId a identity_reference y envía directamente al Runtime Bridge. Esa ruta puede omitir Identity/Organization/Membership/Licensing/Entitlement/CoreExecutionPipeline.
- apps/gateway existe solo con README y sin manifest ni API; se describe como futuro punto de comunicación. apps/portal es interfaz, no Composition Root.

## 2. Arquitectura propuesta

No se crea un nuevo paquete de gobierno. Los contracts neutrales permanecen en packages/contracts; cada dominio mantiene sus adapters/providers en el paquete owner; orquestación vive en el directorio execution-orchestration existente.

Estructura objetivo —propuesta de ubicaciones, no archivos creados—:

    apps/gateway/                         System Entry único futuro; actualmente README-only
    packages/contracts/src/foundation/    Contratos neutrales, sin lógica
    packages/context-engine/src/
      providers/
        IdentityProvider.ts
        OrganizationProvider.ts
        WorkspaceProvider.ts
      resolver/
        IdentityResolver.ts
        MembershipResolver.ts
      models/
        referencias y modelos scoped de Membership
    packages/system-commercial/
      models/
        OrganizationLicense y WorkspaceEntitlement alineados
      services/
        LicenseProvider.ts
        EntitlementResolver.ts
    packages/consumer-registry/src/authorization/
      AuthorizationEngine.ts              Única decisión TypeScript/Core
    packages/execution-orchestration/
      package.json                         Registrar directorio existente en workspace
      services/
        CoreExecutionPipeline.ts
        ExecutionGrantIssuer.ts
    packages/system-runtime/src/system_runtime/
      grant verifier + execution            Etapa futura; no se implementa ahora
    packages/universal-adapter/src/
      request normalization/client           Cliente del único System Entry

apps/gateway es el host candidato al único System Entry descrito por los documentos previos. No se confunde con el Gateway interno del System Runtime ni con Runtime Bridge. No se agregan gateways por vertical.

## 3. Ubicación definitiva por componente

### Identity Provider y IdentityResolver

**Paquete:** packages/context-engine.  
**Ubicación de implementación:** src/providers/IdentityProvider.ts y src/resolver/IdentityResolver.ts.

Identity pertenece al Core. El proveedor de autenticación externo prueba issuer/subject; el provider/resolver Core mapea esa prueba a identity_reference global, comprueba estado y no acepta consumerId como identidad. Context Engine ya posee los modelos contextuales adecuados y depende de contracts; no se crea un nuevo identity package. Secretos y credenciales no se almacenan en Context Engine.

### Organization Provider, Workspace Provider y Membership Resolver

**Paquete:** packages/context-engine.  
**Ubicaciones:** src/providers/OrganizationProvider.ts, src/providers/WorkspaceProvider.ts, src/resolver/MembershipResolver.ts y modelos bajo src/models/.

Este es el owner de resolución de contexto y relaciones Core. Organization es raíz lógica de aislamiento/licencia; Workspace tiene un único parent Organization. Membership requiere organization-scope y workspace-scope explícitos, estado y vigencia. El resolver verifica las relaciones y entrega facts al pipeline; no decide capability/action.

Los contracts Foundation existentes tienen un workspace_reference opcional y role_reference singular, insuficientes para representar los scopes/role assignments aprobados. Hay que alinearlos antes de implementar el resolver; la ubicación no cambia por esa necesidad.

### License Provider y Entitlement Resolver

**Paquete:** packages/system-commercial.  
**Ubicaciones:** models y services actuales del mismo paquete, en particular evolución de SystemLicense/CommercialAccount/LicenseManager y services/LicenseProvider.ts y services/EntitlementResolver.ts.

La licencia pertenece a Organization. El provider lee su estado comercial gobernado; EntitlementResolver asigna solo la porción licenciada a un Workspace y comprueba vigencia/límites. Commercial source puede originar datos, pero Core valida y publica la determinación efectiva. No trasladar esta autoridad a Consumer Registry ni crear un licensing package paralelo.

### Authorization Core

**Paquete y ubicación:** packages/consumer-registry/src/authorization/AuthorizationEngine.ts.

Se conserva como el único AuthorizationEngine TypeScript/Core existente; no se crea un segundo engine en pipeline, adapter o Runtime. El pipeline le pasa un conjunto coherente de facts ya resueltos y el engine emite la decisión final para principal, memberships, Organization, Workspace, consumer/assignment, capability, action, contexto y policy.

La implementación actual es mínima, no satisface todavía ese input y está acoplada a DefaultConsumerRegistry. Debe evolucionar sin convertirse en provider de Identity/Organization/Licensing. La clase no se instancia privadamente por cada UniversalAdapter.

### CoreExecutionPipeline

**Paquete y ubicación:** packages/execution-orchestration/services/CoreExecutionPipeline.ts, evolucionando el directorio actual in-place.

No se crea packages/core-governance ni otro pipeline paralelo. Antes de integrarlo, la implementación debe registrar el directorio con package.json/tsconfig y dependencias explícitas, corregir o aislar imports legacy no resueltos y retirar la ruta simulada ALLOW. El pipeline inyecta providers, registry/assignment, AuthorizationEngine único, auditoría e issuer; no es dueño de las fuentes de datos ni de las reglas de proveedores.

### ExecutionGrant Issuer

**Paquete y ubicación:** packages/execution-orchestration/services/ExecutionGrantIssuer.ts, en el mismo límite de CoreExecutionPipeline.

Solo firma después de una decisión ALLOW y auditoría durable. Consume un signer/key service controlado por Core; no guarda claves privadas en UniversalAdapter, Runtime Bridge o consumer. El tipo Foundation actual es solo DTO. Antes de emisión que pueda cruzar el boundary debe alinearse/versionarse para audience, issuer, policy version, membership/assignment bindings, capability version, nonce, digest de payload y firma.

## 4. Mapa de componentes

| Componente | Paquete recomendado | Responsabilidad |
|---|---|---|
| Identity Provider | packages/context-engine | Resolver estado de una Identity Core desde mapping autenticado |
| IdentityResolver | packages/context-engine | Mapear issuer/subject verificados a identity_reference global |
| Organization Provider | packages/context-engine | Resolver Organization, estado, owner y parentage |
| Workspace Provider | packages/context-engine | Resolver Workspace y validar su Organization padre |
| Membership Resolver | packages/context-engine | Resolver memberships de Organization/Workspace, roles scoped, vigencia/revocación |
| License Provider | packages/system-commercial | Leer Organization License efectiva y estado/fuente |
| Entitlement Resolver | packages/system-commercial | Validar Workspace Entitlement subordinado y límites |
| Consumer Registry/Assignment | packages/consumer-registry más relación Core aprobada | Mantener consumer global; validar assignment versionado en Workspace |
| AuthorizationEngine único | packages/consumer-registry/src/authorization | Emitir única decisión ALLOW/DENY con facts resueltos |
| CoreExecutionPipeline | packages/execution-orchestration | Orquestar resoluciones, precondiciones, autorización única y resultado |
| ExecutionGrant Issuer | packages/execution-orchestration | Firmar grant acotado tras ALLOW/auditoría |
| Foundation type contracts | packages/contracts/src/foundation | Interfaces/DTOs neutrales; sin providers ni policy |
| Grant verifier / Runtime executor | packages/system-runtime | En futuro verificar integridad/claims y ejecutar, sin decidir permisos |
| Consumer request adapter | packages/universal-adapter | Normalizar request hacia System Entry único; sin authority ni bypass directo |

## 5. Dirección de dependencias

    apps/gateway (System Entry único)
        → execution-orchestration (pipeline y grant issuer)
            → context-engine (identity/org/workspace/membership)
            → system-commercial (license/entitlement)
            → consumer-registry (consumer/assignment y AuthorizationEngine)
            → contracts (types compartidos)

    UniversalAdapter → apps/gateway
    RuntimeBridgeClient/Bridge → transporte solo después del grant
    System Runtime → verifier/ejecución, sin consulta a providers de permisos

contracts permanece como leaf: no importa paquetes owners. Context Engine, System Commercial y Consumer Registry no importan execution-orchestration. El pipeline es el composition layer. AuthorizationEngine recibe referencias/facts, pero no importa Context Engine ni System Commercial; esto evita ciclos y mantiene un único punto de composición.

## 6. Orden de implementación

1. **Identity Provider y Organization Provider.** Crear adapters Core reales en Context Engine; seleccionar fuente de autenticación y almacenamiento/mapping; definir lifecycle de organización y owner. No usar defaults ni fixtures como fuente operativa.
2. **Workspace Provider.** Agregar provisioning/lookup con parent Organization, estado, cuotas y auditoría.
3. **Membership Resolver.** Alinear el contrato a scopes explícitos, persistir memberships/role assignments y comprobar estado/vigencia/revocación.
4. **License Provider.** Evolucionar System Commercial de consumer/tenant-scoped a Organization License; definir contrato con la fuente comercial y precedencia.
5. **Entitlement Resolver y Consumer Assignment.** Asignar capacidades por workspace dentro de los límites de License; controlar catálogo/versiones/quotas.
6. **Authorization Core.** Evolucionar el AuthorizationEngine existente para consumir facts completos y policy versionada, sin segundo engine.
7. **CoreExecutionPipeline.** Registrar execution-orchestration como paquete, reemplazar ALLOW simulado y conectar providers por inyección; no hacer Runtime dispatch todavía.
8. **ExecutionGrant Issuer.** Completar schema y firma segura, nonce/digest/audience, auditoría y lifecycle; emitir solo tras ALLOW.
9. **System Entry e integración Runtime futura.** apps/gateway es el host único candidato; conectar adapter y Runtime solo con grants firmados y verificador aprobado.

## 7. Riesgos y mitigaciones

| Riesgo | Mitigación estructural |
|---|---|
| Providers nuevos duplicados en varios paquetes | Cada dominio tiene un owner único: Context Engine para identidad/relaciones; System Commercial para licencia/entitlement |
| Consumer Registry se convierte en owner de identidad/licencia | Mantenerlo como registry global de apps y punto actual del único AuthorizationEngine |
| Ciclo de dependencias | contracts leaf; providers no importan pipeline; pipeline compone por inyección |
| Autorización Python y TypeScript simultáneas | Solo TypeScript Core decide para grants; Python AuthorizationRuntime queda fuera de ese path y requiere transición posterior a verificador |
| UniversalAdapter omite Core | Normalizar hacia System Entry único; prohibir envío directo que no esté precedido por pipeline/grant |
| Orchestrator acepta datos por presencia | Sustituir/aislar simulación; fail closed ante proveedor ausente/error/mismatch |
| execution-orchestration no registrado | Añadir manifest/deps al mismo directorio durante fase aprobada; no crear paquete paralelo |
| Grant actual no firmado | No emitir a Runtime hasta completar contrato y signer/verifier |
| Dependencia de estado in-memory | Conectar fuentes persistentes y definir consistencia/revocación antes de uso productivo |
| apps/gateway se confunde con Runtime Gateway | Mantenerlo como único System Entry Core; el Gateway Python sigue siendo runtime admission boundary y no decide permisos |

## 8. Límites de responsabilidad

- **Core decide:** resuelve identidad/relaciones, valida licencias y entitlements, aplica policy, emite decisión y firma ExecutionGrant.
- **Runtime ejecuta:** en la frontera futura verifica integridad/validez mecánica del grant, ejecuta y registra. No realiza autorización de policy.
- **Bridge transporta:** conserva el envelope; no resuelve identidad, licencia, entitlement o permisos.
- **Verticales consumen:** registran declarations y ejecutan lógica propia; no crean autoridad global ni grants.
- **System AI comprende y ayuda:** consulta vistas/eventos mediante Core y propone cambios; no reemplaza Core Authority.

## 9. Alcance y validación

Esta auditoría fue de lectura. Se verificaron ubicaciones, manifests, imports visibles y roles actuales de los paquetes. No se ejecutó build/test porque no hubo cambio de código.

La ruta docs/governance/SYSTEM-CORE-GOVERNANCE-DECISIONS-APPROVAL.md indicada por la solicitud no existe; se utilizó la aprobación existente en la raíz. No se movió el documento ni se alteraron los documentos de referencia. El worktree ya mostraba modificaciones locales previas en packages/contracts, context-engine, consumer-registry y universal-adapter; no fueron creadas ni modificadas durante esta auditoría.

No se implementó código.  
No se modificaron paquetes.  
No se modificaron verticales.  
No se modificó Runtime.  
No se modificó System AI.  
No hubo commits ni pushes.

Siguiente paso aprobado: Implementación de Identity Provider y Organization Provider según arquitectura definida.

