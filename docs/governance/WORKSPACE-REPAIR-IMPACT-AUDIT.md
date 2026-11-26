# Auditoría de impacto de reparaciones recientes del workspace

**Fecha de revisión:** 2026-11-04  
**Rama:** `migration/legal-to-system`  
**Alcance:** solo lectura del estado actual; sin cambios de código/configuración, instalación de dependencias, commits ni push.

## 1. Resumen ejecutivo

- `consumer-registry` pasa el comando TypeScript solicitado (exit code 0). Esto no valida sus tests: el `tsconfig` excluye `*.test.ts` y `*.tests.ts`.
- `context-engine` falla con **75 diagnósticos TypeScript**. Hay problemas de dependencias/tipos Node, pero también errores reales de imports, casing, tipos y valores `null`. No se explica solo por una instalación incompleta.
- `universal-adapter` falla con **103 diagnósticos**: **59 TS6059** por importar fuentes de otros paquetes fuera de su `rootDir` efectivo, errores de tipos en el adaptador y errores de globals de tests.
- El workspace no tiene `pnpm-lock.yaml`; `pnpm-workspace.yaml` incluye `packages/*`, que no incorpora el paquete anidado `packages/infrastructure/postgres`. `pg` está declarado allí, pero no en `context-engine`, que también lo importa.
- El checkout ya estaba ampliamente modificado. Además de los cinco archivos incluidos en el contexto de la auditoría, el estado actual modifica `packages/contracts/src/index.ts` y `packages/execution-orchestration/services/ExecutionOrchestrator.ts`, y contiene archivos nuevos para `AuthorizationEngine` y `CoreProviders`. Por ello, **no se puede certificar que el workspace completo preserve intactos los contratos o la arquitectura Core**. Esos cambios no se atribuyen automáticamente a las cinco reparaciones enumeradas.

**Conclusión:** existen causas de configuración/entorno y dependencias, pero también defectos de código verificables. No hay evidencia suficiente para etiquetar los errores restantes como heredados: varias fuentes de error están modificadas o sin seguimiento en Git.

## 2. Reparaciones detectadas

| Archivo | Estado y efecto observado |
|---|---|
| `packages/consumer-registry/src/IdentityAdapterFoundation.ts` | Archivo nuevo y sin seguimiento en Git. Declara puertos/modelos neutrales de identidad; no implementa autenticación ni persistencia. No está exportado por `packages/consumer-registry/src/index.ts`. |
| `packages/consumer-registry/src/models/ConsumerRegistry.tests.ts` | Modificado. El chequeo solicitado no lo valida porque está excluido por el `tsconfig`. |
| `packages/consumer-registry/tsconfig.json` | Modifica `target/lib` a ES2022, establece `rootDir: "../.."` y excluye nombres `*.test.ts`/`*.tests.ts`. El rootDir pasa a ser la raíz del repositorio; esto permite compilar imports de fuentes hermanas, pero puede cambiar la estructura emitida bajo `dist` frente a `main: "dist/index.js"`/`types: "dist/index.d.ts"`. No se ejecutó una compilación con emisión para comprobar los artefactos. |
| `packages/context-engine/tsconfig.json` | Modifica `target`/`lib` a ES2022, `rootDir` a `../..` y excluye tests. |
| `packages/universal-adapter/tsconfig.json` | Modifica `target/lib` a ES2022 y añade exclusiones `*.test.ts`/`*.tests.ts`. No define rootDir propio; el chequeo informa rootDir efectivo en `packages/universal-adapter`, incompatible con imports de código fuente desde otros paquetes. `AdapterTests.ts` no coincide con los patrones excluidos. |

## 3. Estado actual por paquete

| Paquete | Resultado solicitado | Dependencias y referencias | Evaluación |
|---|---|---|---|
| `consumer-registry` | `npx tsc -p packages/consumer-registry/tsconfig.json --noEmit`: **exit 0**, sin diagnósticos. | Declara `punto-cero-contracts: workspace:^`; `paths` resuelve directamente `../contracts/src/index.ts`. `package.json` solo declara TypeScript como devDependency; `test` es un placeholder. | Compilación TypeScript del conjunto incluido pasa; los tests no se compilan ni ejecutan con ese comando. La configuración de rootDir requiere validar la ruta de salida antes de considerar funcional el paquete publicado/consumido. |
| `context-engine` | **Exit 1, 75 diagnósticos.** | Declara solo `punto-cero-contracts: workspace:^`, pero sus fuentes importan `pg` y usan tipos/globals de Node. Resuelve contratos por fuente (`../../../contracts/src`). | Mixto: faltan dependencias/tipos declarados y hay imports/tipos inválidos en las fuentes que entran al programa. |
| `universal-adapter` | **Exit 1, 103 diagnósticos.** | Declara contratos y consumer-registry como `workspace:^`; `paths` apunta a sus fuentes y `adapter.ts` las importa mediante rutas relativas. También importa `runtime-contracts` por fuente. No declara framework de tests. | Desajuste de límites de paquete/rootDir, errores reales de tipado y tests incluidos accidentalmente por el patrón de nombres. |

### Resolución de dependencias del workspace

- Tanto `package.json` raíz como `pnpm-workspace.yaml` describen `packages/*` y `apps/*`; `packages/infrastructure/postgres` es un paquete anidado y queda fuera de ese patrón.
- `packages/infrastructure/postgres/package.json` declara `pg` y `@types/pg`; `packages/context-engine/package.json` no declara ninguno de ellos, pese a importar `pg`.
- No se encontró `pnpm-lock.yaml`. Hay `node_modules` en `packages/infrastructure/postgres`, pero no en los tres paquetes auditados; el `node_modules` raíz observado solo contiene `.vite` y `.vitest-cache`.
- `@types/node` no está declarado por `context-engine`; esto concuerda con los diagnósticos de `process`, `console` y `crypto`. No se instalaron ni restauraron dependencias durante esta auditoría.
- En consecuencia, `pg` es tanto **dependencia ausente del manifest de context-engine** como **módulo no disponible en su resolución local actual**. La ausencia de Node typings es también de declaración/resolución, no evidencia de un defecto en el compilador.

## 4. Errores encontrados

Los conteos siguientes son diagnósticos del comando indicado; las repeticiones del mismo error en varias líneas se cuentan por separado.

### `context-engine` — 75 diagnósticos

| Código/cantidad | Archivo y líneas | Error y causa probable |
|---|---|---|
| TS2307 / 29 | `audit/AuditRepository.ts:14`; `providers/postgres/PostgresIdentityProvider.ts:4-6`; `PostgresMembershipProvider.ts:4-7`; `PostgresOrganizationProvider.ts:4-6`; `PostgresWorkspaceProvider.ts:4-6`; `repositories/ContextRepository.ts:8-9`; `SessionRepository.ts:8-9`; `resolver/entitlement.ts:7-8`; `resolver/index.ts:7`; `resolver/license.ts:7-8`; `resolver/membership.ts:9-10`; `resolver/organization.ts:7-8`; `resolver/workspace.ts:7-8` | `pg` no está declarado/resuelto en el paquete. Los demás módulos referenciados no existen en esas rutas o tienen una ruta relativa incorrecta (p. ej., `../model`, `../governance/entitlementResolver`, `../models/organization`). Esto último es defecto de código/import, no se corrige instalando paquetes. |
| TS2584 / 20 | `audit/AuditRepository.ts:55`; providers PostgreSQL: Identity `42,67`, Membership `56,101,131`, Organization `42,63`, Workspace `42,63`; `repositories/ContextRepository.ts:60,86,103,129`; `SessionRepository.ts:58,83,100,123,140,161` | `console` no está en la biblioteca ES2022 configurada; falta el entorno/tipado Node para compilar fuentes de servidor. |
| TS2304 / 9 | `audit/AuditRepository.ts:70,91,114` (tres usos por línea) | `crypto` no está tipado como global en la configuración actual. |
| TS2591 / 5 | `providers/postgres/config.ts:6-10` | `process` no está tipado; falta `@types/node` resoluble/declarado por el paquete. |
| TS2322 / 3 y TS2345 / 3 | `governance/CoreProviders.ts:119-120,157-158,198-199` | El helper `uniqueByReference<T extends Record<string, unknown>>` rechaza los contratos de `OrganizationReference`, `WorkspaceReference` y `Membership`; el `Map` inferido tampoco coincide con los tipos específicos. Defecto de tipado en el código actual. |
| TS2322 / 5 | `resolver/entitlement.ts:38`; `license.ts:37`; `membership.ts:48`; `organization.ts:35`; `workspace.ts:40` | Se devuelve `error: null` aunque el tipo admite `string | undefined`, no `null`. Defecto de código. |
| TS1149 / 1 | `resolver/membership.ts:8` | Importa `models/identity` mientras el archivo existente es `models/Identity.ts`; colisión de casing, detectada por `forceConsistentCasingInFileNames`. Defecto de import/nombre, potencialmente oculto en FS sin sensibilidad a mayúsculas. |

Los errores de `CoreProviders.ts`, repositorios y resolvers citados aparecen en archivos nuevos sin seguimiento; `models/Identity.ts` y `resolver/index.ts` están modificados. No corresponde declararlos “heredados” sin comparar contra un baseline limpio.

### `universal-adapter` — 103 diagnósticos

| Código/cantidad | Archivo y líneas | Error y causa probable |
|---|---|---|
| TS6059 / 59 | `src/adapter.ts:11`; `src/transport/RuntimeBridgeClient.ts:7`; además de barrels/imports bajo `consumer-registry`, `contracts`, `infrastructure/postgres` y `runtime-contracts` | Las rutas `paths`/relativas compilan fuentes TypeScript de paquetes hermanos dentro del programa, fuera del rootDir efectivo (`packages/universal-adapter`). Es un desajuste de configuración/resolución entre paquetes; 59 son manifestaciones del mismo problema. |
| TS6133 / 1 | `src/adapter.ts:53` | `context` se declara y no se usa. |
| TS2739 / 2 | `src/adapter.ts:71,117` | El `ExecutionRequest` carece de `consumer_reference`, `action`, `payload` y `timestamp`; el `Entitlement` carece de `entitlement_reference` y `limits`. |
| TS2741 / 2 | `src/adapter.ts:78,125` | Faltan `provider_reference` en `IdentityReference` y `assignment_reference` en `ConsumerAssignment`. |
| TS2322 / 3 | `src/adapter.ts:92,100,111` | Dos objetos no satisfacen `Membership`; en la línea 111 se asigna `string` a `LicenseStatus`. |
| TS2339 / 1 | `src/adapter.ts:176` | `AdapterRequest` no declara la propiedad `identity` utilizada por el código. |
| TS2416 / 2 | `src/consumers/one/OneExternalConnectorClient.ts:18,23` | Las implementaciones de `connect`/`disconnect` no son compatibles con las firmas de la interfaz. |
| TS2593 / 16 y TS2304 / 17 | `src/models/AdapterTests.ts:11-107` | Faltan globals de test (`describe`, `beforeEach`, `it`, `expect`). El archivo usa el nombre `AdapterTests.ts`, por lo que las exclusiones `*.test.ts`/`*.tests.ts` no lo apartan; el manifest tampoco declara Vitest ni tipos de test. |

Los diagnósticos de `adapter.ts` son incompatibilidades reales entre los valores construidos y los contratos actuales, no un fallo de instalación. El archivo está modificado en el checkout. `AdapterTests.ts` también está modificado.

## 5. Clasificación

| Clasificación | Evidencia |
|---|---|
| **CODE_DEFECT** | Imports/rutas no resueltas dentro de `context-engine`; incompatibilidad de casing; valores `null` contra `string | undefined`; genérico de `CoreProviders`; valores incompletos/incorrectos en `universal-adapter/src/adapter.ts`; firmas de `OneExternalConnectorClient`. |
| **ENVIRONMENT_CONFIGURATION** | `console`, `crypto` y `process` sin tipos Node visibles; workspace sin lockfile y sin instalación en los paquetes auditados. Estas condiciones explican parte de los errores, pero no los imports internos rotos ni los errores estructurales. |
| **DEPENDENCY_CONFIGURATION** | `context-engine` importa `pg` sin declararlo; faltan `@types/pg`/`@types/node` resolubles en ese paquete; `packages/infrastructure/postgres` queda fuera del patrón de workspace; fuentes hermanas se incorporan mediante alias/rutas en vez de una salida de paquete consumible; tests del adapter incluidos sin tipos/framework declarado. |
| **LEGACY_ISSUE** | **Ninguno confirmado.** Los archivos de error examinados están modificados o son nuevos sin seguimiento; el checkout no ofrece un baseline limpio que permita atribuir los defectos al estado previo. |

## 6. Riesgo arquitectónico

- **Impacto atribuible a los cinco archivos enumerados:** la nueva fundación de identidad es un conjunto de interfaces y no está exportada por el barrel del consumer-registry; las otras reparaciones son de tests/configuración. No hay una modificación directa a `AuthorizationEngine.ts` hecha por esos cinco archivos.
- **Límite de lo que puede certificarse:** el estado general de Git sí contiene cambios fuera de esa lista:
  - `packages/contracts/src/index.ts` está modificado (36 inserciones y 179 eliminaciones según `git diff --numstat`).
  - `packages/consumer-registry/src/authorization/AuthorizationEngine.ts` y `packages/context-engine/src/governance/CoreProviders.ts` son archivos nuevos sin seguimiento.
  - `packages/execution-orchestration/services/ExecutionOrchestrator.ts` está modificado (7 inserciones y 120 eliminaciones).
  - También están modificados `universal-adapter/src/adapter.ts` y otros archivos del contexto.
- Por tanto, **el diff completo sí toca el surface de contratos y la ruta de autorización/orquestación**. No se puede afirmar que la arquitectura System Core completa permanezca intacta ni atribuir esos cambios a las reparaciones listadas sin una comparación de autoría/baseline.
- Riesgo global: **medio-alto hasta revisar por separado los cambios de contratos, autorización y orquestación**. Los cambios de tsconfig también pueden alterar rutas de artefactos de salida aunque el chequeo `--noEmit` pase.

## 7. Recomendación del siguiente paso

En una tarea de reparación posterior y autorizada:

1. Acordar un baseline limpio y separar los cambios de arquitectura de los cambios de build.
2. Corregir el inventario de workspaces/manifest/lockfile y declarar las dependencias directas de `context-engine`.
3. Decidir una única estrategia de consumo entre paquetes (paquete compilado/proyecto referenciado o fuentes dentro de un rootDir común); validar `main`/`types` contra la salida real.
4. Resolver los errores de imports, tipos/casing y modelos de `context-engine` y `universal-adapter`.
5. Configurar y ejecutar tests por separado; los tres comandos de esta auditoría solo comprueban TypeScript y excluyen parte de los tests.

## Evidencia y límites de ejecución

Se ejecutaron exactamente estos comandos:

```text
npx tsc -p packages/consumer-registry/tsconfig.json --noEmit
  exit 0; sin salida

npx tsc -p packages/context-engine/tsconfig.json --noEmit
  exit 1; 75 diagnósticos TypeScript

npx tsc -p packages/universal-adapter/tsconfig.json --noEmit
  exit 1; 103 diagnósticos TypeScript
```

`git status --short` estaba en la rama `migration/legal-to-system` y mostraba 353 líneas antes de crear este informe. `git diff --stat` resumía 27 archivos rastreados: 513 inserciones y 847 eliminaciones. El árbol de trabajo ya estaba sucio antes de la auditoría; no se revirtieron ni alteraron esos cambios. No se ejecutaron tests, builds con emisión, instalaciones, commits ni pushes.
