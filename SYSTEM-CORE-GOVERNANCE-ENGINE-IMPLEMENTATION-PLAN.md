# System Core Governance Engine Implementation Plan

Fecha: 2026-11-02  
Estado: propuesta técnica para revisión; no implementa código ni aprueba decisiones pendientes.  
Base: Foundation Contracts y la auditoría SYSTEM-CORE-GOVERNANCE-ENGINE-AUDIT.md.

## 1. Objetivo y principios

Evolucionar los contratos estáticos hacia providers y un único pipeline Core, sin gateway por vertical ni decisión duplicada.

- Core resuelve Identity, Organization, Workspace, Membership, License, Entitlement y Consumer Assignment.
- AuthorizationEngine TypeScript mantiene la decisión única ALLOW/DENY. El pipeline coordina y no replica reglas.
- Los providers informan datos autoritativos; no emiten permiso.
- Runtime, en una etapa posterior, valida un ExecutionGrant firmado y ejecuta. No recibe grants sin firma ni vuelve a autorizar.
- Runtime Bridge solo transporta.
- Verticales siguen como consumers y System AI accede mediante interfaces gobernadas por Core.
- Todos los fallos de resolución, validación o dependencia generan DENY/no grant; errores internos no se convierten en ALLOW.

## 2. Gates previos a implementación

Resolver y aprobar antes de crear providers concretos:

1. **Identidad y confianza de ingreso:** proveedor de autenticación, formato verificado issuer/subject, mapping a identity_reference, revocación y dónde termina el límite confiable. Los campos identity/org/workspace de ExecutionRequest no bastan como credenciales.
2. **Membership:** decidir scopes separados OrganizationMembership y WorkspaceMembership o un contrato discriminado; definir herencia, roles, fuente de role_reference, vigencia y revocación.
3. **Tenancy/Organization:** provisioning, ownership, jerarquía y mapping de organization a partición técnica.
4. **Licensing:** source of truth comercial, una o varias licencias por Organization, precedence, país/jurisdicción, fechas, suspensión/revocación y transiciones.
5. **Entitlement:** asignación/revocación workspace-scoped, enforcement de limits y fuente de medición de cuotas.
6. **Consumer assignment/capability:** mecanismo persistente de habilitación Consumer→Workspace y versión/catálogo de capabilities. El contrato actual y ConsumerRegistry no cubren assignment.
7. **Authorization:** traducir la decisión arquitectónica a input/policy completa del AuthorizationEngine actual; definir acción, membership/role facts, assignments y políticas versionadas. No crear un segundo engine en pipeline.
8. **Pipeline packaging:** packages/execution-orchestration no tiene manifest y tiene imports legacy no resueltos. Confirmar que se evoluciona in-place, añadirlo al workspace con dependencias explícitas en la fase de implementación y retirar/bloquear la ruta simulada. No crear un segundo pipeline.
9. **Grant:** alinear ExecutionGrant con Authority Decision: issuer, audience, contract/policy version, membership y assignment evidence, entitlement(s), key/signature, nonce/replay y binding del payload. Seleccionar signer antes de emitir grants consumibles.
10. **Aprobación arquitectónica:** SYSTEM-CORE-FOUNDATION-ARCHITECTURE-DECISION.md contiene principios establecidos y también detalles listos para aprobación final; obtener aprobación expresa de los detalles pendientes antes de implementar esos comportamientos.

## 3. Orden de implementación propuesto

### Etapa 1 — Providers base

#### 1A. Identity Provider

- **Archivos candidatos:** packages/context-engine/src/providers/IdentityProvider.ts; adaptación del modelo en src/models/Identity.ts.
- **Contratos:** IdentityReference, IdentityProvider, IdentityResolver.
- **Responsabilidad:** leer identidad Core por referencia; resolver issuer/subject autenticado a identidad estable; retornar inexistente/inactiva como ausencia/estado, sin defaults.
- **Dependencias:** proveedor de autenticación elegido y almacenamiento seguro del mapping. Authentication valida la prueba; Identity Provider no guarda credenciales.
- **Riesgos:** colisión issuer/subject, credenciales revocadas, trust de campos caller-supplied, exposición de PII.
- **Gate:** no aceptar identity_reference únicamente porque venga en ExecutionRequest.

#### 1B. Organization y Workspace Providers

- **Archivos candidatos:** packages/context-engine/src/providers/OrganizationProvider.ts; packages/context-engine/src/providers/WorkspaceProvider.ts; evolución de OrganizationContext y WorkspaceContext.
- **Contratos:** OrganizationReference/OrganizationProvider y WorkspaceReference/WorkspaceProvider.
- **Responsabilidad:** resolver estado/owner de Organization y estado/parent de Workspace desde una fuente Core; ninguna escritura vertical.
- **Dependencias:** provisioning/admnistración Core, persistence adapter y decisión de tenancy técnica.
- **Riesgos:** workspace huérfano, organization incorrecta, tenant legado que contradice Organization.
- **Gate:** confirmar que workspace.organization_reference coincide exactamente con Organization resuelta.

#### 1C. License Provider

- **Archivos candidatos:** packages/system-commercial/models/SystemLicense.ts y CommercialAccount.ts evolucionados; servicios LicenseManager/CommercialManager adaptados o fachada nueva en el mismo owner.
- **Contratos:** LicenseReference y LicenseProvider.
- **Responsabilidad:** leer Organization License y sus estados/fechas. La fuente comercial puede emitir datos/eventos, pero Core proyecta el estado autoritativo de ejecución.
- **Dependencias:** organización persistida, plan/product catalog, evento comercial, transacciones y auditoría.
- **Riesgos:** migrar consumerId/tenantId a organization_reference, estado duplicado con LicensingEngine, precedencia de varias licencias.
- **Gate:** consumer-scoped LicensingEngine Map deja de ser store decisor; no mantener dos fuentes de licencia.

### Etapa 2 — Resolvers y evaluación de scope

#### 2A. IdentityResolver

- **Archivo candidato:** packages/context-engine/src/resolver/IdentityResolver.ts.
- **Contrato:** IdentityResolver + IdentityResolutionInput.
- **Entrada confiable:** issuer/subject ya verificados en el System Entry; no contraseña/token crudo.
- **Resultado:** identity_reference Core y status; null, ambigüedad o error implica DENY.

#### 2B. Membership Resolver

- **Archivos candidatos:** packages/context-engine/src/models/MembershipContext.ts y packages/context-engine/src/resolver/MembershipResolver.ts; evolucionar Membership solo tras decidir scope.
- **Contratos:** Membership, MembershipResolver.
- **Responsabilidad:** hallar memberships exactas identity/org/workspace; verificar active, valid_from/valid_until y revocación; devolver hechos para AuthorizationEngine.
- **Dependencias:** Identity/Organization/Workspace Providers y almacenamiento de roles.
- **Riesgos:** interpretar workspace_reference ausente como acceso a todos los workspaces; roles sin policy; status stale.
- **Gate:** membresía org sola no otorga acceso workspace sin herencia aprobada explícitamente.

#### 2C. Entitlement Resolver y License Decision

- **Archivos candidatos:** servicios de packages/system-commercial, manteniendo entitlement bajo el owner de License; no crear store duplicado en consumer-registry.
- **Contratos:** Entitlement, EntitlementResolver, LicenseReference y LicenseProvider.
- **Responsabilidad:** resolver entitlement activo para el workspace/capability y comprobar que su license_reference apunta a licencia de esa Organization; validar vigencia y límites.
- **Dependencias:** License Provider, Workspace Provider, capability catalog, consumer assignment y, para cuotas, usage/metering.
- **Riesgos:** entitlement fuera del alcance licenciado, capability de otro consumer, cuotas sin medición.
- **Gate:** agregar/definir LicenseDecision en contrato o servicio antes de pipeline; Foundation actual no expresa resultado de evaluación comercial completo.

### Etapa 3 — CoreExecutionPipeline

- **Ubicación candidata:** packages/execution-orchestration/services/CoreExecutionPipeline.ts, evolucionando el directorio existente in-place. No abrir un segundo pipeline ni duplicar gateway.
- **Contrato request:** packages/contracts/src/foundation/execution/ExecutionRequest.ts después de resolver la confianza de su identidad/contexto.
- **Dependencias inyectadas:** IdentityResolver/IdentityProvider, OrganizationProvider, WorkspaceProvider, MembershipResolver, LicenseProvider, EntitlementResolver, Consumer Registry/assignment, AuthorizationEngine TypeScript y Audit sink.
- **Flujo:** recibir request de System Entry → verificar principal autenticado → resolver identity → organization → workspace → membership → licencia → entitlement + consumer assignment/capability → invocar una vez AuthorizationEngine → registrar outcome.
- **Salida:** ExecutionDecision DENY ante cualquier ausencia/error/inconsistencia. Solo una decisión ALLOW puede habilitar la siguiente etapa.
- **No debe:** contener reglas duplicadas de autorización, defaults, registros por vertical, acceso directo a stores verticales o llamada directa al Runtime sin grant válido.
- **Riesgos:** imports legacy ausentes, nombre ExecutionRequest duplicado entre contratos y S23, paquete no registrado y múltiples instancias privadas del AuthorizationEngine.
- **Gate:** retirar o aislar la ruta ExecutionOrchestrator que fabrica ALLOW; documentar package manifest/dependencies y una sola composition root aprobada antes de enlazar apps.

### Etapa 4 — ExecutionGrant generation

- **Ubicación candidata:** servicio ExecutionGrantIssuer junto al pipeline en packages/execution-orchestration/services/, con contrato compartido en ubicación aprobada; no generar grants desde consumers.
- **Contrato base existente:** ExecutionGrant v1 en packages/contracts/src/foundation/execution/ExecutionGrant.ts.
- **Trabajo previo:** completar contract versioning y agregar bindings indicados por Foundation Authority Decision: issuer/audience, policy version, membership/consumer-assignment evidence, capability version, entitlement/license refs, key/signature, nonce anti-replay y payload/request digest.
- **Dependencias:** decisión ALLOW del AuthorizationEngine, audit event durable, signer/keystore del Core, TTL policy y canonicalización de payload.
- **Riesgos:** grant forjable, expiración mayor que membership/license, replay, cambio de payload, key rotation y semántica de revocación.
- **Gate:** si signer, contrato firmado o audit fallan, no emitir grant. El DTO v1 sin firma no se entrega a Runtime.

### Etapa 5 — Integración futura con Runtime

- **Archivos candidatos:** contrato wire versionado de packages/runtime-contracts y el cliente/transport existente solo tras aprobación separada; apps/gateway podría ser el único System Entry si su README/manifest se concreta.
- **Contratos:** ExecutionGrant firmado y envelope request/result compatible.
- **Responsabilidad Core:** enviar grant posterior a una decisión ALLOW. Bridge transporta.
- **Responsabilidad Runtime:** verificar firma, issuer, audience, expiración, binding y anti-replay; ejecutar y devolver resultado. No resuelve identidad/membership/licencia ni hace una segunda autorización.
- **Riesgos:** drift TS/Python/JSON schemas, doble autoridad Python, replay y bypass de Core.
- **Gate:** Runtime permanece intacto durante etapas 1–4; activar integración solo tras aprobar contrato y verifier.

## 4. Dependencias y dirección de imports

Dirección propuesta, siempre sin imports hacia arriba:

System Entry / Composition Root
→ CoreExecutionPipeline
→ Foundation contracts + Context Engine + System Commercial + Consumer Registry/AuthorizationEngine
→ adapters de persistencia/autenticación/comercial.

Contracts permanece leaf. Context Engine no importa Consumer Registry ni System Commercial. System Commercial puede consumir contratos neutrales, pero nunca importar pipeline. Consumer Registry no mantiene licencia organizacional. El pipeline depende de los providers; los providers no dependen del pipeline.

## 5. Criterios de aceptación por etapa

- Ningún provider devuelve registros por defecto ni transforma error en dato activo.
- Cada resolución queda correlacionada con request_id, source/provenance y estado comprobable.
- Cualquier mismatch de identity/org/workspace/license/entitlement/consumer/capability/action no genera grant.
- AuthorizationEngine TypeScript emite la única decisión y el pipeline no convierte DENY en ALLOW.
- No hay dispatch Runtime con ExecutionGrant v1 no firmado.
- Bridge y Runtime no consultan fuentes de permisos.
- Verticales y System AI no reciben lógica ni autoridades nuevas.

## 6. Riesgos generales

1. **Confundir contrato con proveedor:** interfaces compilables no demuestran identidad, licencia o membership real.
2. **Defaults históricos:** DefaultResolver/Factories pueden producir status active sin fuente.
3. **Autoridad duplicada:** LicensingEngine in-memory, AuthorizationEngine mínimo y AuthorizationRuntime Python pueden divergir; solo AuthorizationEngine Core decide en esta ruta.
4. **Datos de caller:** organization_reference/workspace_reference del request son seleccionadores, no evidencia de acceso.
5. **Modelo comercial heredado:** consumer/tenant-scoped requiere migración conceptual aprobada, no una conversión silenciosa.
6. **Scope incompleto:** Membership scope, workspace assignment y role policy no están cerrados.
7. **Paquete pipeline legacy:** falta manifest e imports referencian módulos ausentes.
8. **Grant no confiable:** v1 no incluye firma/payload binding ni toda la evidencia requerida.
9. **Observabilidad y AI:** eventos deben publicarse desde Core con minimización de datos y autorización por scope; no leer stores directamente.

## 7. Recomendación y estado de aprobación

Recomendación: aprobar primero los gates de confianza, membership, asignaciones y grant. Después implementar providers y resolvers con fuentes reales; luego cablear el pipeline en el directorio existente tras resolver su package boundary. Mantener Runtime fuera hasta contar con grant firmado/verificable.

Este plan no autoriza código. La Architecture Decision consolidada sirve de base, pero su sección Implementation Readiness identifica decisiones listas para aprobación final y bloqueos; esos detalles deben aprobarse antes de darles comportamiento productivo.

## 8. Confirmaciones de alcance

- No se modificó código.
- No se modificaron Legal, Medical, One, Business ni System AI.
- No se modificó Runtime, Runtime Bridge ni certificaciones.
- No se hicieron migraciones, commits ni pushes.

