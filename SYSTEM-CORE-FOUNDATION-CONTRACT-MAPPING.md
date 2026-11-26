# System Core Foundation Contract Mapping

## Alcance y criterio

Auditoría de solo lectura previa a Fase 2.2. Se revisaron `packages/context-engine`, `packages/system-commercial`, `packages/execution-orchestration`, `packages/consumer-registry` y `packages/contracts`, incluidos los modelos públicos y los exports. No se modificó código durante esta auditoría.

Los contratos Foundation de esta fase deben ser declaraciones neutrales, sin importaciones hacia motores, consumidores, context engine, Runtime o servicios comerciales. Los proveedores son contratos abstractos; esta fase no crea implementaciones ni fuentes de datos.

## Inventario y recomendación

| Área | Contrato/modelo existente | Ubicación | Estado actual | Reutilización recomendada |
|---|---|---|---|---|
| Identity | `IdentityUniversal` | `packages/context-engine/src/models/Identity.ts` | Modelo de referencia; no autentica ni obtiene identidades de una fuente real. Su factory asigna valores por defecto. | No importar desde `contracts`: conservar como modelo de contexto existente; crear referencia Foundation explícita y no predeterminada. |
| Identity | `ContextIdentity` | `packages/context-engine/src/context.ts` | Solo `identityId`, `type` y `status`; no incluye referencia de proveedor ni resolución. | Conceptualmente alineado, pero insuficiente para el contrato de proveedor solicitado. |
| Identity | `identity.ts` | `packages/contracts/types/identity.ts` | Archivo fuera de `src` y del `rootDir`; contiene texto malformado con marcadores como `%type%`, no tipos TypeScript válidos. | No reutilizar ni exportar. Se deja intacto. |
| Organization | `OrganizationContext` | `packages/context-engine/src/models/OrganizationContext.ts` y `src/context.ts` | Referencia estructural; no hay provider ni autoridad de persistencia. | Referenciar el dominio en documentación; Foundation agrega el contrato explícito requerido, sin dependencia inversa. |
| Workspace | `WorkspaceContext` | `packages/context-engine/src/models/WorkspaceContext.ts` y `src/context.ts` | Incluye referencia de organización y estado; no realiza provisioning ni aislamiento. | Conceptualmente alineado; Foundation agrega provider con contrato neutral. |
| Workspace | `Workspace` | `packages/contracts/src/index.ts` | Contrato legacy de entorno (`id`, `name`, `type`, `active`), sin `organization_reference`. | Mantener para compatibilidad; no sustituye `WorkspaceReference` Foundation. |
| Membership | — | No encontrado en los paquetes auditados | No hay modelo ni resolver operativo de membership. | Crear contrato Foundation; no asigna roles ni valida accesos por sí mismo. |
| Consumer Registry | `ConsumerUniversal` y modelos relacionados | `packages/consumer-registry/src/models/` | Registro declarativo de consumidores y capacidades; no resuelve identity/org/workspace. | No duplicar en contracts. `consumer_reference` en ejecución es un identificador opaco; la integración queda para otra fase. |
| Authorization | `AuthorizationEngine` | `packages/consumer-registry/src/authorization/AuthorizationEngine.ts` | Evalúa consumidor/capability/context/identity con datos del registry. No es provider de identidad o membership. | No importar el engine desde contratos. `ExecutionDecision` solo expresa el resultado neutral. |
| Licensing | `LicensePlan`, `LicensingEngine` | `packages/consumer-registry/src/licensing/` | Plan en memoria indexado por `consumerId`; evalúa estado y capabilities incluidas. No es provisioning por organización. | No reutilizar como `LicenseProvider`; documentar la diferencia de scope. |
| Licensing | `SystemLicense`, `LicenseManager` | `packages/system-commercial/models/` y `services/LicenseManager.ts` | Modelo comercial asociado a `consumerId`/`planId`; interfaz de ciclo de vida, sin contrato Foundation organization/workspace. | Referencia futura posible mediante adapter aprobado; no introducir dependencia en `contracts`. |
| Entitlement | `SystemPlan` y capabilities del plan | `packages/system-commercial/models/SystemPlan.ts`; `packages/consumer-registry/src/licensing/LicensePlan.ts` | Capacidades asociadas a plan/consumer; no existe entitlement explícito por workspace. | Crear `Entitlement` y resolver contractual en Foundation, sin reglas de evaluación. |
| Execution Request | `ExecutionRequest` | `packages/execution-orchestration/models/ExecutionRequest.ts` | Contrato legacy del orquestador S23, con forma y dependencias propias. | No reutilizar como el nuevo contrato: Foundation request requiere identity, organization, workspace, consumer, capability, action, payload y timestamp. |
| Execution Orchestration | `ExecutionOrchestrator` | `packages/execution-orchestration/services/ExecutionOrchestrator.ts` | Prototipo; valida presencia de strings y contiene un flujo expresamente simulado que devuelve `ALLOW`. El directorio no muestra `package.json`. | No conectar ni usar como autoridad en esta fase. Queda fuera de modificaciones. |
| Contracts public API | Tipos legacy y constantes | `packages/contracts/src/index.ts` | Contiene declaraciones públicas; también reexporta rutas `src/types/*` que no existen y un objeto runtime `contracts` que referencia interfaces/tipos borrados en JavaScript. | Conservar las declaraciones legacy válidas y constantes; corregir solo exports inválidos para exponer Foundation desde la raíz. |
| Context resolution | `DefaultResolver` | `packages/context-engine/src/resolver/index.ts` | Implementación stub que devuelve identity, organization, workspace y license `default` con estado `active`. | No reutilizar para decisiones ni datos reales; no depender de ella desde contratos. |

## Dependencias y ciclos

`context-engine` y `consumer-registry` declaran dependencia en `punto-cero-contracts`. `contracts` debe permanecer como paquete hoja: no importar ninguno de esos paquetes ni `system-commercial`, `execution-orchestration`, Runtime o verticales. Los contratos nuevos no importan entre dominios; el barrel de Foundation únicamente los reexporta. Esta dirección evita ciclos nuevos.

El `src/index.ts` actual referencia módulos `./types/...` que no están dentro de `packages/contracts/src`. Además, una interfaz/type no existe como valor JavaScript, por lo que no puede poblar el objeto runtime `contracts`. La corrección de exports queda limitada al entry point solicitado y no reconstruye ni modifica el material legacy fuera de `src`.

## Decisión de mapeo

Se crearán contratos estructurales neutrales en `packages/contracts/src/foundation/` para Identity, Organization, Workspace, Membership, Licensing y Execution. Se expondrán desde `packages/contracts/src/index.ts`. No se reescriben los tipos de context-engine, Registry, system-commercial ni execution-orchestration ni se conectan providers.

`ExecutionGrant` en esta fase es un tipo de datos, no una credencial verificable. No tendrá firma criptográfica, JWT ni implementación de emisión/validación; ningún Runtime debe confiar en él hasta una fase posterior de firma y validación acordada.

## Validación de entorno previa

La auditoría encontró `tsc` global disponible. El intento previo de invocar `pnpm exec tsc` no llegó al compilador: pnpm rechazó el campo `packageManager`/specifier `pnpm@>=8.0.0` asociado a `apps/portal`. No se instalaron dependencias ni se modificó metadata para sortearlo. El typecheck directo del paquete se ejecutará después de la implementación.

## Estado de esta etapa

- Auditoría de contratos completada.
- No se modificó código en Fase 2.1.
- No se modificó Runtime, Bridge, consumers, System AI ni certificaciones.
