# SYSTEM-CORE PROVIDER ARCHITECTURE — FASE 6 BLOQUE 2
## 2. Principios Arquitectónicos
## 3. Responsabilidad de cada provider

### 3.1 IdentityProvider

**Objetivo:** Resolver identidad global sin decidir permisos.

**Responsabilidades:**
- Entregar identidad verificada (o fallar cerrado).
### 3.2 OrganizationProvider

**Objetivo:** Organización como raíz lógica de aislamiento y titularidad de licencia.

**Responsabilidades:**
- Proveer estructura de organización (organizationId, nombre, tipo, status).
- Relacionar organización con licencias y workspaces.
- No contener lógica de asignación de usuarios (eso corresponde a MembershipProvider).
### 3.3 WorkspaceProvider

**Objetivo:** Workspace perteneciente a Organization, con contexto operativo y asignación de consumers.

**Responsabilidades:**
- Proveer estructura de workspace (workspaceId, organizationId, nombre, tipo, status).
- Relacionar workspace con consumers y memberships.
- No decidir permisos de acceso (eso corresponde a MembershipProvider).
### 3.4 MembershipProvider

**Objetivo:** Relación Identity → Organization → Workspace. Roles. Membresías.

**Objetivo crítico:** Membership NO equivale a autorización. Solo aporta evidencia de pertenencia.

**Responsabilidades:**
- Proveer constancia de que un identity está asignado a una organization y workspace.
### 3.5 LicenseProvider

**Objetivo:** Organization License. Estado. Vigencia. Plan.

**Objetivo crítico:** LicenseProvider NO debe decidir autorización. Solo proveer constancia de licencia.

**Responsabilidades:**
- Proveer estructura de license (licenseId, organizationId, plan, status, vigencia).
### 3.6 EntitlementProvider

**Objetivo:** Capacidades habilitadas. Workspace entitlement. Límites futuros.

**Responsabilidades:**
- Proveer constancia de qué capacidades están habilitadas para un workspace.
- Definir entitlement (no confunda con authorization — eso es posterior).
- No tomar decisiones de acceso.
## 4. Integración con CoreExecutionPipeline

Diseñar cómo quedaría el flujo de resolución:

```
Request
  ↓
IdentityResolver (usa IdentityProvider → IdentityUniversal)
## 5. Dependencias entre providers

```
IdentityProvider ← ningún depende (base foundation)
OrganizationProvider ← IdentityProvider (needs identityId para organización)
WorkspaceProvider ← OrganizationProvider (needs organizationId para workspace)
MembershipProvider ← IdentityProvider + OrganizationProvider + WorkspaceProvider
LicenseProvider ← OrganizationProvider (organizationId obligatorio)
## 6. Riesgos

- **Riesgo alto:** Si algún proveedor empieza a contener lógica vertical inadvertida, violaría las restricciones del sistema.
- **Riesgo medio:** Si los contratos de los providers no son lo suficientemente estrictos, podría haber incompatibilidades en el pipeline.
- **Riesgo bajo:** Si la decisión de posponer la persistencia y autenticación real dificulta las pruebas integrables en el futuro.
EntitlementProvider ← LicenseProvider + WorkspaceProvider
AuthorizationEngine ← Identity + Organization + Workspace + Membership + License + Entitlement
ExecutionGrantIssuer ← AuthorizationEngine (solo si ALLOW)
## 7. Decisiones pendientes

- Definir exactamente qué tipos de `role` son horizontales vs verticales en Membership.
- Definir la enumeración `LicensePlan` universal (sin contenido vertical).
- Definir la enumeración `WorkspaceType` universal.
- Definir la enumeración `IdentityUniversalSource` ya existente vs necesidad de nuevas valores.
- Definir el contrato exacto de error en cada provider (qué información incluir).
Runtime ← ExecutionGrantIssuer (recibe grant estructurado)
## 8. Plan de implementación posterior

**FASE 6 BLOQUE 3:** Implementación de IdentityProvider (solo estructura, sin persistencia).
**FASE 6 BLOQUE 4:** Implementación de OrganizationProvider, WorkspaceProvider, MembershipProvider.
## 9. Validaciones (NO ejecutar tests)

FASE 6 BLOQUE 2 STATUS: COMPLETADO / DISEÑO ARQUITECTÓNICO

Documentos creados:
- SYSTEM-CORE-PROVIDER-ARCHITECTURE.md

Archivos modificados: 0 (solo diseño, sin código)
Código modificado: NO

Confirmación:
"No se modificaron Legal, Medical, Business, One, System AI ni certificaciones."
- **Coherencia arquitectónica:** Todos los providers siguen el patrón de input/output sin efectos secundarios.
- **Ausencia de duplicación:** No hay solapamiento de responsabilidades entre providers.
- **Separación Core / Vertical:** Ningún provider contiene referencias a Legal, Medical, Business, One.
- **Compatibilidad con ExecutionGrant:** El flujo de resolución produce datos compatibles con la estructura ExecutionDecision y execution_context.
**FASE 6 BLOQUE 5:** Implementación de LicenseProvider y EntitlementProvider.
**FASE 6 BLOQUE 6:** Integración con CoreExecutionPipeline y validación end-to-end (solo estructuras, sin ejecución real).
**FASE 6 BLOQUE 7:** Testing de coherencia arquitectónica y ausencias de verticales.
```
  ↓
OrganizationResolver (usa OrganizationProvider → OrganizationStructure)
  ↓
WorkspaceResolver (usa WorkspaceProvider → WorkspaceStructure)
  ↓
MembershipResolver (usa MembershipProvider → MembershipRecord)
  ↓
LicenseResolver (usa LicenseProvider → LicenseStructure)
  ↓
EntitlementResolver (usa EntitlementProvider → EntitlementStructure)
  ↓
AuthorizationEngine (valida Policy S22 → ALLOW/DENY/REVIEW)
  ↓
ExecutionGrantIssuer (emite grant si ALLOW)
  ↓
Runtime (ejecuta la granted capability)
```

**Validaciones en cada etapa:**
- Fail-closed: cualquier etapa puede retornar error estructural y el pipeline se detiene
- Sin valores default: cada stage requiere input explícito
- Sin identidad inventada: IdentityResolver no crea identidad, solo resuelve o falla
- Sin decisiones verticales: todos los tipos y roles deben ser horizontales
- No contener lógica vertical.

**Input:**
- workspaceId: string (obligatorio)
- capabilityRequests: string[] (opcional) — capacidades solicitadas para verificar

**Output:**
- EntitlementStructure — constancia de capacidades habilitadas
- error?: string

**Dependencias:**
- Consumido por: EntitlementResolver en pipeline
- Consume referencia de: LicenseProvider, WorkspaceProvider

**Contrato propuesto:**
```typescript
interface EntitlementProvider {
  resolver(input: EntitlementResolverInput): EntitlementResolverOutput
}

interface EntitlementResolverInput {
  workspaceId: string
  capabilityRequests?: string[]
}

interface EntitlementResolverOutput {
  entitlement: EntitlementStructure
  error?: string
}
```
- No decidir autorización sobre la licencia (eso corresponde a AuthorizationEngine).
- No contener lógica vertical.
- Proporcer constancia del plan de licencia vigente.

**Input:**
- organizationId: string (obligatorio)
- licensePlan: LicensePlan (universal plan type, no vertical)
- checkVigencia?: boolean (opcional)

**Output:**
- LicenseStructure — constancia de licencia organizativa
- error?: string si la licencia no existe o está expirada

**Dependencias:**
- Consumido por: LicenseResolver en pipeline
- Provee referencia a EntitlementProvider

**Contrato propuesto:**
```typescript
interface LicenseProvider {
  resolver(input: LicenseResolverInput): LicenseResolverOutput
}

interface LicenseResolverInput {
  organizationId: string
  licensePlan?: LicensePlan
  checkVigencia?: boolean
}

interface LicenseResolverOutput {
  license: LicenseStructure
  error?: string
}
```
- Definir role dentro del membership (role: string — debe ser horizontal, no vertical).
- No autorizar acceso (solo evidencia de pertenencia).
- No contener lógica de autorización vertical.

**Input:**
- identityId: string (obligatorio)
- organizationId: string (obligatorio)
- workspaceId: string (obligatorio)
- role: string (obligatorio) — debe ser tipo horizontal (ej: "member", "admin" sin contenido vertical)

**Output:**
- MembershipRecord — constancia de pertenencia
- error?: string si la relación no es válida

**Dependencias:**
- Consumido por: Pipeline (después de IdentityResolver y OrganizationResolver)
- Consume referencia de: IdentityProvider, OrganizationProvider

**Contrato propuesto:**
```typescript
interface MembershipProvider {
  resolver(input: MembershipResolverInput): MembershipResolverOutput
}

interface MembershipResolverInput {
  identityId: string
  organizationId: string
  workspaceId: string
  role: string
}

interface MembershipResolverOutput {
  membership: MembershipRecord
  error?: string
}
```
- No tener lógica vertical.

**Input:**
- workspaceId: string (obligatorio)
- organizationId: string (obligatorio) — debe pertenecer a una organización existente
- workspaceType: string (obligatorio) — tipo de workspace universal
- name: string (opcional)
- status: WorkspaceStatus (active | inactive | pending)

**Output:**
- WorkspaceStructure — constancia de workspace
- O error si el workspace no pertenece a la organización indicada

**Dependencias:**
- Sin dependencias a Verticales
- Consumido por: WorkspaceResolver en pipeline
- Provee referencia a MembershipProvider

**Contrato propuesto:**
```typescript
interface WorkspaceProvider {
  resolver(input: WorkspaceResolverInput): WorkspaceResolverOutput
}

interface WorkspaceResolverInput {
  workspaceId: string
  organizationId: string
  workspaceType: string
  name?: string
  status?: WorkspaceStatus
}

interface WorkspaceResolverOutput {
  workspace: WorkspaceStructure
  error?: string
}
```
- No tener lógica vertical.

**Input:**
- organizationId: string (obligatorio)
- organizationType: string (obligatorio) — tipo organizativo universal
- name: string (opcional)
- status: OrganizationStatus (active | inactive | pending | deleted)

**Output:**
- OrganizationStructure — constancia organizativa
- O error si la organización no existe o está inactiva

**Dependencias:**
- Sin dependencias a Verticales
- Sin dependencias a Membership directo
- Consumido por: OrganizationResolver en pipeline

**Contrato propuesto:**
```typescript
interface OrganizationProvider {
  resolver(input: OrganizationResolverInput): OrganizationResolverOutput
}

interface OrganizationResolverInput {
  organizationId: string
  organizationType: string
  name?: string
  status?: OrganizationStatus
}

interface OrganizationResolverOutput {
  organization: OrganizationStructure
  // o error
  error?: string
}
```
- Proporcionar identidadId, identityType, status, source como constancia.
- No autenticar contra sistemas externos.
- No contener lógica vertical (Legal/Medical/Business/One).
- No asignar permisos ni capacidades.

**Input:**
- identityId: string (obligatorio)
- identityType: string (obligatorio) — debe ser un tipo universal, no vertical
- status: IdentityUniversalStatus (active | inactive | pending | deleted)
- source: IdentityUniversalSource (system | institutional | base)

**Output:**
- IdentityUniversal — estructura de constancia, sin activación ni clasificación
- O error estructural si los inputs son inválidos

**Dependencias:**
- Sin dependencias a Verticales
- Sin dependencias a sistemas de persistencia
- Puede consumirse desde CoreExecutionPipeline::IdentityResolver

**Contrato propuesto:**
```typescript
interface IdentityProvider {
  resolver(input: IdentityResolverInput): IdentityResolverOutput
}

interface IdentityResolverInput {
  identityId: string
  identityType: string
  status: IdentityUniversalStatus
  source: IdentityUniversalSource
}

interface IdentityResolverOutput {
  identity: IdentityUniversal
  // o error Estructural
  error?: string
}
```

- **Neutralidad de dominio:** Ningún provider contendrá lógica de Legal, Medical, Business o One. Solo estructuras y contratos.
- **Inyección de dependencia:** Los providers serán consumidos por CoreExecutionPipeline a través de interfaces, no de implementaciones concretas.
- **Fail-closed:** Ante información faltante o inválida, los providers declarar imposibilidad, no completarán información.
- **Determinista:** Mismo input → mismo output (o error consistente), sin comportamiento oculto.
- **Unidireccionalidad:** Flujo unidireccional en el pipeline: Identity → Organization → Workspace → Membership → License → Entitlement → Authorization → Grant.
- **Sin persistencia aún:** Los providers definen interfaces y contratos; la persistencia se añadirá en fase posterior.
- **Sin autenticación real:** Los providers validan estructuras y relaciones, no autentican credentials contra sistemas externos.
- **Sin lógica de negocio:** Los providers solo materializan relaciones y estados, no contienen reglas de negocio verticales.

**Fecha:** 2026-11-02
**Autor:** Continuación FASE 6
**Estado:** DISEÑO ARQUITECTÓNICO
**Repositorio:** C:\Users\darwi\punto-cero-system

## 1. Objetivo

Diseñar la arquitectura de los providers que permitirán que System Core deje de depender de valores sintéticos o in-memory, manteniendo la neutralidad y las restricciones de las verticales (Legal/Medical/Business/One/System AI). Este diseño sentará las bases para la implementación en bloquees posteriores sin violar las restricciones de autoridad existentes.
