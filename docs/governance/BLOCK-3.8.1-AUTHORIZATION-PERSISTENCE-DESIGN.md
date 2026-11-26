# Block 3.8.1 — Authorization Persistence Design

**Fecha:** 2026-11-04  
**Repositorio:** Punto Cero System Core  
**Alcance:** auditoría de solo lectura y propuesta conceptual. No se modificaron código, contratos, migraciones ni seeds.

## 1. Executive Summary

La certificación Block 3.8 sigue bloqueada porque la decisión de política y la asignación consumer-workspace que habilitan ALLOW no tienen una fuente persistente PostgreSQL. Existe un contrato Foundation para `ConsumerAssignment`, pero el resolver de asignaciones disponible mantiene datos en memoria; no hay un contrato de policy ni repositories/tablas para ninguno de los dos conceptos.

Se propone mantener ambas responsabilidades en System Core: persistir y resolver políticas explícitas y asignaciones por workspace, y continuar delegando la decisión final al `AuthorizationEngine`. Las policies gobiernan quién puede ejecutar qué acción de un consumer y bajo qué scope/roles; license y entitlement son prerrequisitos independientes de capacidad y no deben sustituirse ni duplicarse en la policy. Esta propuesta es conceptual: no contiene SQL ni autoriza cambios de esquema.

## 2. Estado actual Block 3.8

**Clasificación actual: `BLOCKED_BY_MISSING_REPOSITORY`.**

La conexión PostgreSQL, el tooling Vitest local del paquete y los tests de conexión y autorización fueron reportados como PASS en los bloques anteriores. El test de autorización utiliza una regla y un `ConsumerAssignmentResolver` configurados en memoria, por lo que demuestra integración técnica, pero no una decisión ALLOW gobernada enteramente por fuentes PostgreSQL.

El reporte [BLOCK-3.8-AUTOMATED-RUNTIME-CERTIFICATION-READINESS.md](./BLOCK-3.8-AUTOMATED-RUNTIME-CERTIFICATION-READINESS.md) documenta esa limitación. No se ejecutaron tests como parte de este bloque.

## 3. Evidencia del bloqueo

- `AuthorizationEngine` recibe `readonly CoreAuthorizationRule[]` en su constructor; no consulta persistencia. Sin una regla coincidente, falla de forma cerrada.
- `PostgresAuthorizationResolver` llama `authorizeCore()` con evidencia resuelta por repositories, pero obtiene el assignment a través de `ConsumerAssignmentResolver`, una dependencia inyectada.
- `ConfiguredWorkspaceConsumerAssignmentResolver` guarda los assignments en un `Map` en memoria.
- `packages/infrastructure/postgres/src/repositories/` contiene repositories para identity, organization, workspace, membership, license, entitlement, consumer, grant y audit. No hay `AuthorizationPolicyRepository` ni `ConsumerAssignmentRepository`.
- El inventario de `packages/infrastructure/postgres/migrations/` incluye tablas de consumers, memberships, licenses, entitlements, grants y audit, pero no `authorization_policies` ni `consumer_assignments`.
- `grants.policy_id` en la migración 010 tiene una FK autorreferente a `grants(id)`, no una relación a una entidad de policy. El resolver actual guarda `null` ahí. La persistencia de policy requerirá tratar esta discrepancia en una migración futura aprobada.

## 4. Análisis de contratos existentes

### Execution

`ExecutionRequest` transporta `request_id`, identidad, organización, workspace, consumer, `capability_reference`, `action`, `payload` y timestamp. `ExecutionDecision` puede llevar `policy_reference` y contexto resuelto. Las variantes de `ExecutionGrant` incluyen referencias de consumer, capability, acción, licencia, entitlement, assignment y policy. Estos contratos proveen referencias compatibles para enlazar evidencia; no definen el almacenamiento ni la evaluación de policies.

### Consumer assignment

`packages/contracts/src/foundation/consumer/ConsumerAssignment.ts` sí define un contrato:

- `assignment_reference`
- `workspace_reference`
- `consumer_reference`
- estado `active | inactive | revoked`
- `valid_from` y `valid_until` opcionales
- `ConsumerAssignmentResolver.resolveAssignment(workspace_reference, consumer_reference)`

El contrato no implica una implementación PostgreSQL.

Además, `packages/consumer-registry/src/ConsumerAssignment.ts` contiene otro modelo, de forma y alcance distintos: `assignmentId`, scope, fechas, capabilities y limits. No es el contrato que usa `AuthorizationEngine` (`ConsumerAssignment` de Foundation). Antes de implementar persistencia, debe fijarse explícitamente cuál es el modelo autoritativo para autorización Core; no se deben mezclar ambos ni modificar contratos públicos en este bloque.

### Licensing, workspace y membership

- `LicenseReference` asocia una licencia con una organización, estado, capabilities y limits.
- `Entitlement` relaciona workspace, capability y license, con estado, límites y vigencia.
- `WorkspaceReference` pertenece a una organización.
- `Membership` representa la relación de identidad con organización o workspace, e incluye roles y vigencia.

No se encontró un contrato de Authorization Policy en los directorios Foundation examinados.

### Distinciones de dominio

| Concepto | Qué representa | Qué no representa |
|---|---|---|
| `ConsumerRegistry` | Registro Core del consumer: identidad del consumer, tipo, estado y capabilities que declara. `AuthorizationEngine` comprueba registro, estado y capability declarada. | No concede por sí solo el uso de un consumer en un workspace ni autoriza una acción de usuario. |
| `ConsumerAssignment` | Relación explícita de un consumer registrado con un workspace, estado y período de vigencia. | No es una membresía de identidad ni una licencia; no sustituye una policy. |
| Workspace membership | Relación de una identidad con organización/workspace, incluidos roles, estado y vigencia. | No registra un consumer ni habilita por sí misma sus capabilities. |
| Capability entitlement | Habilitación de capability para un workspace y una licencia determinada, con estado, límites y vigencia. | No define roles de usuario ni una regla de acción ALLOW/DENY. |
| Authorization Policy | Regla Core que evalúa consumer, capability, acción, scope y roles, con scopes opcionales de organización/workspace. | No debe convertir una licencia o entitlement ausentes en una autorización. |

### Compatibilidad de las reglas existentes

`CoreAuthorizationRule` requiere `policy_reference`, `effect` (`ALLOW | DENY`), consumer, capability, acción, `membership_scope` y roles; organización y workspace son opcionales. La implementación actual da precedencia a una regla DENY coincidente y requiere una regla ALLOW coincidente; si no hay policy aplicable, deniega.

La regla no incluye license, entitlement, prioridad ni vigencia. El engine valida license, entitlement y assignment por separado antes de evaluar rules. La futura lectura persistente deberá suministrar al engine reglas que representen ese contrato y definir cómo filtrar estados/vigencias sin cambiar silenciosamente su semántica. El motor actual no da significado a un campo de prioridad.

## 5. Diseño conceptual: Authorization Policies

**Propósito:** almacenar reglas explícitas de autorización gobernadas por System Core y proveer al `AuthorizationEngine` la representación `CoreAuthorizationRule` correspondiente.

### Campos conceptuales propuestos

| Campo | Función |
|---|---|
| `id` | Identificador interno UUID para relaciones persistentes. |
| `policy_reference` | Identificador estable y único expuesto como referencia de policy en decisiones/grants. |
| `consumer_reference` | Consumer objetivo; referencia al consumer registrado en Core. |
| `capability_reference` | Capability declarada por el consumer y solicitada en el request. |
| `action` | Acción que debe coincidir con `ExecutionRequest.action`. |
| `effect` | Efecto explícito `ALLOW` o `DENY`. |
| `membership_scope` | `organization` o `workspace`; determina de qué membership se leen los roles. |
| `role_references` | Conjunto de roles requeridos, compatible con la regla actual. |
| `organization_reference` | Scope opcional; vacío significa que la regla no limita la organización. |
| `workspace_reference` | Scope opcional; vacío significa que la regla no limita el workspace. |
| `status` | Ciclo de vida de la regla; solo políticas habilitadas deben participar en autorización. |
| `valid_from`, `valid_until` | Ventana temporal opcional de efectividad. |
| `created_at`, `updated_at` | Trazabilidad de cambios administrativos. |

No se propone una columna de condiciones arbitrarias ni una DSL: el engine actual no las evalúa. Una ampliación de expresividad exigiría diseño y compatibilidad explícitos.

### Relación con los demás conceptos

- **Consumer:** relación directa requerida; evita rules para consumers no registrados. El registro sigue siendo fuente de estado y capabilities declaradas.
- **Capability y action:** dimensiones de coincidencia de la policy. Son referencias/valores, no entidades administradas por un catálogo en el esquema auditado.
- **Organization y workspace:** scopes opcionales de la regla; el workspace debe pertenecer a la organización resuelta para que la regla sea elegible.
- **Membership y roles:** la policy requiere roles dentro del scope de membership indicado; no administra las memberships.
- **License y entitlement:** son gates separados. La licencia corresponde a organización + capabilities y el entitlement a workspace + licencia + capability. El engine los valida antes de policy matching. No se recomienda duplicar esos grants en `authorization_policies` ni añadir un `license_reference` sin una necesidad semántica aprobada y soporte de evaluación correspondiente.

### Estados y lectura

Estados conceptuales: `draft`, `active`, `inactive` y `revoked`; la expiración puede derivarse de `valid_until`. La selección debe excluir estados no activos y filas fuera de vigencia. Como `CoreAuthorizationRule` no lleva estado ni fechas, el mecanismo de carga debe resolver elegibilidad antes de entregar las reglas al engine.

La configuración actual del engine captura una lista de reglas al construirlo. La arquitectura de implementación debe definir cómo se refresca esa lista tras cambios administrativos —por ejemplo, carga al inicializar y recarga controlada— sin cambiar la decisión fail-closed ni introducir una fuente de policy en verticales. La frescura de cambios no está definida por los contratos actuales.

### Índices conceptuales

- Unicidad para `policy_reference`.
- Índice de búsqueda por `consumer_reference`, `capability_reference`, `action` y `status`.
- Índices de scope por `organization_reference` y `workspace_reference`, útiles para filtrar reglas generales y específicas.
- Índice/estrategia de consulta por vigencia (`valid_from`, `valid_until`) si la carga consulta rules efectivas en cada refresh.
- La estrategia de roles debe coincidir con el formato persistido; si se conserva como colección JSON, considerar indexarla solo si el patrón de consulta medido lo justifica.

La semántica DENY-overrides actual debe conservarse. Para resultados reproducibles, la carga debe tener orden determinista, aunque el engine no define precedencia entre varias reglas del mismo efecto.

## 6. Diseño conceptual: Consumer Assignments

**Propósito:** persistir la autorización administrativa para que un consumer registrado pueda operar dentro de un workspace durante un período dado.

### Campos conceptuales propuestos

| Campo | Función |
|---|---|
| `id` | Identificador interno UUID. |
| `assignment_reference` | Referencia estable del contrato Foundation. |
| `workspace_reference` | Workspace al que se asigna el consumer. |
| `consumer_reference` | Consumer registrado en System Core. |
| `status` | `active`, `inactive` o `revoked`, conforme al contrato actual. |
| `valid_from`, `valid_until` | Vigencia opcional; `valid_until` vencido no debe resolver como assignment activo. |
| `created_at`, `updated_at` | Trazabilidad de creación y cambios. |

La propuesta inicial asume una asignación vigente por pareja workspace-consumer; el ciclo de vida se actualiza y los eventos históricos se conservan en audit. Si se requiere historial de múltiples períodos como filas independientes, se debe definir una restricción que impida ventanas activas superpuestas antes de implementar.

### Relaciones e índices conceptuales

- FK de `workspace_reference` a `workspaces.workspace_reference`.
- FK de `consumer_reference` a `consumers.consumer_id`.
- Referencia única para `assignment_reference`.
- Restricción de unicidad para la pareja workspace-consumer bajo la decisión de una asignación vigente por pareja.
- Índices por workspace y consumer, y búsqueda compuesta por workspace, consumer y estado para resolver la consulta del contrato.
- Validar que el consumer y workspace estén activos y que las fechas sean coherentes; una fila assignment no los reactiva ni reemplaza la comprobación de registry del engine.

La asignación no lleva capabilities ni roles en la propuesta inicial: esas responsabilidades ya están divididas entre consumer registration, membership/roles, entitlement y policies. Duplicarlas aquí crearía fuentes de verdad en conflicto.

## 7. Modelo relacional propuesto

El siguiente ER conceptual incluye entidades existentes para mostrar las relaciones relevantes y dos entidades futuras. Es ilustrativo; no representa SQL ejecutable ni una migración.

<!-- mermaid-checked: every attribute is `<type> <name> [<key>] ["<description>"]` with at most one of PK/FK/UK, no \n in descriptions, no {} in descriptions, every relationship label is double-quoted -->
```mermaid
erDiagram
    Organization ||--o{ Workspace : "contains"
    Organization ||--o{ License : "licenses"
    Organization ||--o{ Membership : "scopes"
    Workspace o|--o{ Membership : "scopes"
    Workspace ||--o{ Entitlement : "has"
    License ||--o{ Entitlement : "enables"
    Consumer ||--o{ ConsumerAssignment : "receives"
    Workspace ||--o{ ConsumerAssignment : "hosts"
    Consumer ||--o{ AuthorizationPolicy : "is governed by"
    Organization o|--o{ AuthorizationPolicy : "optional scope"
    Workspace o|--o{ AuthorizationPolicy : "optional scope"
    Organization {
        uuid id PK
        string organization_reference UK
    }
    Workspace {
        uuid id PK
        string workspace_reference UK
        string organization_reference FK
        string status
    }
    License {
        uuid id PK
        string license_reference UK
        string organization_reference FK
        string status
    }
    Membership {
        uuid id PK
        string membership_reference UK
        string organization_reference FK
        string workspace_reference FK
        string scope
        string status
    }
    Entitlement {
        uuid id PK
        string entitlement_reference UK
        string workspace_reference FK
        string license_reference FK
        string capability_reference
        string status
    }
    Consumer {
        uuid id PK
        string consumer_reference UK
        string status
    }
    ConsumerAssignment {
        uuid id PK
        string assignment_reference UK
        string workspace_reference FK
        string consumer_reference FK
        string status
    }
    AuthorizationPolicy {
        uuid id PK
        string policy_reference UK
        string consumer_reference FK
        string organization_reference FK
        string workspace_reference FK
        string capability_reference
        string action
        string effect
        string membership_scope
        json role_references
        string status
    }
```

En el esquema existente, las tablas tienen UUID internos y referencias estables de texto. En `consumers`, la columna real es `consumer_id` (única), no `consumer_reference`; el nombre del atributo del diagrama representa la referencia semántica del contrato, no una afirmación de que la columna ya exista con ese nombre. Igual que en el resto del modelo, el mapping físico debe fijarse en una especificación de esquema futura.

`AuthorizationPolicy` no tiene relación directa con `License`: la elegibilidad de license/entitlement se mantiene como verificación previa. `role_references` se deriva de la membership coincidente y no requiere una tabla de roles para el modelo actual.

## 8. Impacto en arquitectura Punto Cero System

- **Core como autoridad:** policies, assignments, su ciclo de vida, resolución y auditoría quedan gobernados por System Core. La decisión final continúa en `AuthorizationEngine`.
- **Sin duplicación en verticales:** Legal, Medical, Business y One se registran como consumers y declaran capabilities; no mantienen policy tables, asignaciones paralelas ni reglas de acceso locales.
- **Integración futura de verticales:** las referencias de consumer/workspace/capability y las asignaciones explícitas permiten habilitar consumers distintos sobre el mismo mecanismo Core, con reglas por scope y roles cuando corresponda.
- **Compatibilidad con System AI:** el flujo conserva las referencias normalizadas de `ExecutionRequest`, `ExecutionDecision` y `ExecutionGrant`; System AI puede consumir la decisión/grant común sin introducir autoridad de autorización independiente. Se requiere que su integración use los mismos gates Core de membership, licencia, entitlement y assignment.
- **Sin bypass de entitlement:** ser consumer registrado o estar asignado a un workspace no basta para ALLOW. La policy no puede eludir licencias, entitlements, memberships ni los estados validados por el engine.

## 9. Riesgos

1. **Doble modelo de assignment:** el modelo interno `packages/consumer-registry/src/ConsumerAssignment.ts` no coincide con Foundation `ConsumerAssignment`. Elegir uno silenciosamente puede producir incompatibilidad funcional.
2. **Carga y frescura de policies:** el engine recibe reglas al construirse; el modo de recarga y el tiempo máximo de propagación de revocaciones están pendientes.
3. **Compatibilidad de policy:** el engine solo evalúa los campos de `CoreAuthorizationRule`; expresividad adicional en base de datos no tendría efecto y sería peligrosa.
4. **Trazabilidad del grant:** la FK actual `grants.policy_id` apunta a `grants(id)`, no a policy. Debe resolverse explícitamente en una migración futura para guardar relación verificable entre decisión y policy.
5. **Ambigüedad de múltiples reglas:** DENY tiene precedencia sobre ALLOW; el orden entre varias reglas del mismo efecto no está especificado.
6. **Cambios de asignación y policy:** actualizaciones y revocaciones deben tener efecto predecible y producir auditoría suficiente; no se debe devolver ALLOW con datos stale sin una política de caché/refresh definida.
7. **Consistencia relacional:** workspace y organización deben corresponder, y las references deben apuntar a consumers, licenses y memberships existentes; no todas estas restricciones pueden expresarse con las FK actuales sin decisiones adicionales de esquema.
8. **Auditoría de denegaciones:** la limitación actual para auditar una identidad inexistente (la FK de `audit_events.aggregate_id` requiere identidad) sigue fuera de este diseño y no debe confundirse con persistencia de policies.

## 10. Próximos pasos recomendados

1. **Block 3.8.2 — Authorization Persistence Specification:** aprobar el modelo canónico de assignment, la definición exacta de estados/vigencias, el comportamiento de refresh de policies, la semántica de múltiples reglas y la relación de grants con policies.
2. Confirmar el mapping de references a las claves físicas actuales (`consumer_id`, `workspace_reference`, `organization_reference`) y restricciones de integridad/uniqueness.
3. Tras aprobar esa especificación, planificar por separado migraciones y repositories PostgreSQL para policies y assignments, wiring en el resolver sin cambiar la autoridad del engine ni delegar decisiones a verticales.
4. Añadir validación de persistencia contra PostgreSQL para alta, consulta, revocación, expiración y aislamiento por workspace/scope; conservar casos DENY fail-closed.
5. Repetir Block 3.8 solo cuando el ALLOW lea rules y assignment desde PostgreSQL y la auditoría pueda identificar la policy que fundamentó la decisión.

### Archivos revisados como evidencia

- Contratos: `packages/contracts/src/foundation/execution/ExecutionRequest.ts`, `ExecutionDecision.ts`, `ExecutionGrant.ts`; `consumer/ConsumerAssignment.ts`; `licensing/LicenseReference.ts`, `Entitlement.ts`, `LicenseProvider.ts`, `EntitlementResolver.ts`; `workspace/WorkspaceReference.ts`, `WorkspaceProvider.ts`, `WorkspaceResolver.ts`; `membership/Membership.ts`, `MembershipResolver.ts`.
- Autorización: `packages/consumer-registry/src/authorization/AuthorizationEngine.ts`, `PostgresAuthorizationResolver.ts`; `packages/consumer-registry/src/assignments/WorkspaceConsumerAssignmentResolver.ts`; `packages/consumer-registry/src/ConsumerAssignment.ts`; `packages/consumer-registry/src/registry/index.ts`.
- PostgreSQL repositories: `IdentityRepository.ts`, `OrganizationRepository.ts`, `WorkspaceRepository.ts`, `MembershipRepository.ts`, `LicenseRepository.ts`, `EntitlementRepository.ts`, `ConsumerRepository.ts`, `GrantRepository.ts`, `AuditRepository.ts`. No se encontró repository de policy ni assignment.
- Migraciones: inventario de `001`–`013`; inspección de `004_create_organizations.sql`, `005_create_workspaces.sql`, `006_create_memberships.sql`, `007_create_licenses.sql`, `008_create_entitlements.sql`, `009_create_consumers.sql`, `010_create_grants.sql`, `011_create_audit_events.sql`, `012_create_system_context.sql` y `013_create_system_sessions.sql`.
- Evidencia previa: `docs/governance/BLOCK-3.7.3-AUTHORIZATION-FLOW-IMPLEMENTATION-AUDIT.md` y `docs/governance/BLOCK-3.8-AUTOMATED-RUNTIME-CERTIFICATION-READINESS.md`.
