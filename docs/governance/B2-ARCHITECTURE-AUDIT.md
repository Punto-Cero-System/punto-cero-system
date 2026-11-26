# Auditoría Arquitectónica de Dependencias — Fase B, Block B.2

**Repositorio:** `Punto Cero System`  
**Alcance:** lectura estática de manifests, fuentes, configuraciones TypeScript, workspace y configuración Turbo.  
**Restricciones respetadas:** no se editaron código, manifests ni configuraciones; no se instalaron dependencias; no se ejecutaron builds, pruebas, commits ni push. Este informe es el único archivo creado para el entregable.

## Resumen Ejecutivo

El workspace declara 13 paquetes con manifest: 12 bajo `packages/` y `punto-cero-portal`. `pnpm-workspace.yaml` cubre los paquetes directos y añade explícitamente `packages/infrastructure/postgres`. La versión de PNPM está fijada en el manifest raíz. Turbo está declarado en la raíz y `turbo.json` usa el formato `pipeline` de Turbo 1; la ejecución no se comprobó porque esta auditoría no permite builds.

El grafo de dependencias de `package.json` no contiene ciclos, pero no representa con fidelidad las dependencias del código. El hallazgo arquitectónico más grave es que Consumer Registry depende de PostgreSQL Infrastructure. Además, varios paquetes importan fuentes de otros paquetes mediante rutas relativas o aliases TypeScript, el paquete Runtime Contracts está referenciado sin ser un paquete del workspace, y hay dependencias internas usadas en código que no figuran en sus manifests.

Los nombres `@pzero/*` no corresponden a nombres de paquetes del workspace. No hay imports de código encontrados para ellos; podrían ser dependencias de publicación externa, por lo que su inexistencia fuera de este repositorio no puede concluirse.

**Conclusión:** el workspace descubre los manifests existentes, pero la arquitectura de dependencias no está lista para certificarse como cerrada. Se recomienda resolver primero el modelo de capas y las referencias internas antes de normalizar TypeScript o scripts.

## Estado del Grafo

La tabla muestra dependencias declaradas por manifests, no dependencias inferidas únicamente de imports:

| Paquete | Dependencias internas declaradas | Observación |
|---|---|---|
| `punto-cero-contracts` | — | No declara paquetes internos. |
| `punto-cero-consumer-registry` | Contracts, Infrastructure PostgreSQL | Dependencia hacia Infrastructure contradice el límite esperado. |
| `punto-cero-context-engine` | Contracts | No depende de Consumer Registry. |
| `punto-cero-universal-adapter` | Contracts, Consumer Registry | No depende de Context Engine. |
| `punto-cero-infrastructure-postgres` | Contracts | Dirección hacia Contracts es apropiada; los imports internos encontrados no siguen esa declaración correctamente. |
| `system-core-execution-orchestration` | — | El código importa Contracts y Consumer Registry, pero el manifest no los declara. No tiene script `build`. |
| `punto-cero-core-client` | Contracts | El código incluye además una ruta local `src/contracts`; no se infiere que sea un ciclo. |
| `system-operations` | — | Sin dependencias internas declaradas. |
| `system-production` | Operations | Declara Operations en `dependencies` y también en `peerDependencies`. |
| `system-commercial` | Operations, Production | Declara ambas en `dependencies` y en `peerDependencies`; importa Contracts desde su fuente sin declararlo. |
| `system-control-plane` | Operations, Production, Commercial | Repite las tres dependencias en `peerDependencies`. |
| `system-intelligence` | `@pzero/core` y siete `@pzero/*` peer dependencies | Ningún nombre coincide con un paquete del workspace; no se encontraron imports de código para estos nombres. |
| `punto-cero-portal` | Contracts, Core Client | Sus aliases TypeScript relativos apuntan a rutas bajo `apps/`, no a `packages/`. |

El grafo extraído de dependencias declaradas no presenta ciclos. Hay, sin embargo, acoplamiento circular a nivel de código entre Consumer Registry y PostgreSQL si se considera su código de producción junto con la prueba de integración de PostgreSQL: Registry importa Infrastructure en `PostgresAuthorizationResolver.ts`, mientras que la prueba de PostgreSQL importa Registry. La segunda dirección es de prueba, no una dependencia de producción declarada.

La secuencia objetivo se interpreta aquí como capas adyacentes, no como una decisión sobre si las flechas representan llamadas, flujo de ejecución o dependencias de compilación. Bajo esa interpretación, no coincide con los manifests: Context Engine no está entre Consumer Registry y Universal Adapter; Infrastructure no está relacionada desde Universal Adapter; Portal no depende de Infrastructure; y Verticales dependen entre sí, pero sus conexiones con Core son incompletas o no declaradas. Si las flechas expresan otra clase de flujo, esa semántica debe fijarse antes de usarla como regla de dependencias.

## Violaciones Arquitectónicas

| Problema | Evidencia | Impacto |
|---|---|---|
| Core depende de Infrastructure | `packages/consumer-registry/package.json:24-25`; `packages/consumer-registry/src/authorization/PostgresAuthorizationResolver.ts:21` | Invierte la dependencia entre Core y Persistence. También eleva el acoplamiento y hace que el Registry requiera una implementación concreta de PostgreSQL. |
| Imports de fuente entre paquetes | 32 imports relativos desde paquetes manifiestos fueron detectados en el análisis estático; detalle agrupado en **Imports Incorrectos**. | Evita consumir APIs/artefactos públicos del paquete, filtra rutas internas y puede incorporar fuentes fuera de `rootDir` del paquete que compila. |
| Contratos PostgreSQL apuntan a una ruta local incorrecta | `packages/infrastructure/postgres/repositories/{WorkspaceRepository,OrganizationRepository,MembershipRepository,LicenseRepository,IdentityRepository,EntitlementRepository}.ts`; los imports `../contracts/src/...` resuelven bajo `packages/infrastructure/postgres/contracts/`, no bajo `packages/contracts/`. | Las interfaces/tipos de Contracts no se importan desde el paquete previsto; esas rutas no existen en la ubicación calculada. |
| Runtime Contracts no está empaquetado | Existe `packages/runtime-contracts/typescript/` y contiene código; tres módulos del Adapter lo importan. No hay `packages/runtime-contracts/package.json`, alias TS ni nombre de paquete para ese directorio. | El código depende de una unidad no reconocida como paquete PNPM y no hay frontera/API declarada para esos tipos compartidos. |
| Dependencias de Execution Orchestration no declaradas | `packages/execution-orchestration/src/CoreExecutionPipeline.ts:13,18`, `CoreGrantIssuer.ts:6`, `ExecutionGrantIssuer.ts:8-9` y `trust/SigningService.ts:1`; el manifest solo declara TypeScript. | El grafo del gestor de paquetes no captura dependencias a Contracts y Consumer Registry; Turbo tampoco puede ordenar esas dependencias mediante `^build`. |
| Vertical Commercial importa Contracts sin declararlo | `packages/system-commercial/src/governance/OrganizationLicenseProvider.ts:7`; `packages/system-commercial/package.json` no declara Contracts. | Manifest y fuentes divergen; el build depende de que la ruta relativa al monorepo siga disponible. |
| Pruebas de PostgreSQL importan Consumer Registry directamente | `packages/infrastructure/postgres/tests/e2e-authorization-certification.test.ts:4-7` | La infraestructura de pruebas conoce detalles internos de Registry; agrega una arista inversa de test y aumenta el acoplamiento de certificación. |

### Imports Incorrectos: todas las rutas relativas detectadas entre límites de paquetes

El recuento incluye imports desde fuentes de paquetes con manifest hacia otros paquetes o directorios externos al paquete. Las líneas corresponden a los imports encontrados; no incluye imports relativos internos normales del mismo paquete.

| Paquete origen | Paquete/destino | Archivo y líneas |
|---|---|---|
| Consumer Registry | Contracts | `packages/consumer-registry/src/assignments/WorkspaceConsumerAssignmentResolver.ts:4`; `src/authorization/AuthorizationEngine.ts:10`; `src/authorization/PostgresAuthorizationResolver.ts:10` |
| Consumer Registry | Infrastructure PostgreSQL | `packages/consumer-registry/src/authorization/PostgresAuthorizationResolver.ts:21` |
| Context Engine | Contracts | `packages/context-engine/src/governance/CoreProviders.ts:15`; `src/providers/postgres/PostgresIdentityProvider.ts:5-6`; `src/providers/postgres/PostgresMembershipProvider.ts:5`; `src/providers/postgres/PostgresOrganizationProvider.ts:5-6`; `src/providers/postgres/PostgresWorkspaceProvider.ts:5-6`; `src/resolver/entitlement.ts:7`; `src/resolver/license.ts:7` |
| Execution Orchestration | Contracts | `packages/execution-orchestration/src/CoreExecutionPipeline.ts:13`; `src/CoreGrantIssuer.ts:6`; `src/ExecutionGrantIssuer.ts:8`; `src/trust/SigningService.ts:1` |
| Execution Orchestration | Consumer Registry | `packages/execution-orchestration/src/CoreExecutionPipeline.ts:18`; `src/ExecutionGrantIssuer.ts:9` |
| Infrastructure PostgreSQL | Contracts y Consumer Registry, solo desde prueba | `packages/infrastructure/postgres/tests/e2e-authorization-certification.test.ts:4-7` |
| System Commercial | Contracts | `packages/system-commercial/src/governance/OrganizationLicenseProvider.ts:7` |
| Universal Adapter | Consumer Registry | `packages/universal-adapter/src/adapter.ts:11-12`; `src/consumers/one/ConsumerIdentityResolver.ts:6`; `src/consumers/one/OneConsumerAdapter.ts:10` |
| Universal Adapter | `packages/runtime-contracts/typescript`, sin manifest | `packages/universal-adapter/src/consumers/one/OneSystemConnector.ts:7`; `src/transport/AdapterRuntimeMapper.ts:7`; `src/transport/RuntimeBridgeClient.ts:7` |

Los seis repositorios PostgreSQL señalados arriba importan `../contracts/src/...`; esa ruta no es una de las rutas correctas hacia el paquete Contracts. El test de integración de PostgreSQL sí calcula rutas a Contracts y Consumer Registry, pero lo hace directamente hacia sus carpetas `src`.

## Dependencias Incorrectas

### Nombres `@pzero/*`

`packages/system-intelligence/package.json:15,18-24` referencia:

- `@pzero/core`
- `@pzero/s21-governance`
- `@pzero/s22-policy`
- `@pzero/s23-execution`
- `@pzero/s29-operations`
- `@pzero/s30-production`
- `@pzero/s31-commercial`
- `@pzero/s32-control-plane`

Ninguno de esos nombres aparece entre los 13 manifests del workspace. El código escaneado en `system-intelligence` no importa esos paquetes. Por tanto, dentro de este repositorio son referencias sin correspondencia; no hay evidencia suficiente para concluir que sean inválidas como dependencias externas publicadas.

### Dependencias duplicadas o potencialmente faltantes

- `system-production`, `system-commercial` y `system-control-plane` duplican dependencias internas en `dependencies` y `peerDependencies`. Se debe decidir por paquete si la relación es dependencia de runtime o peer contract; mantener ambas declaraciones duplica la política de resolución.
- `packages/consumer-registry/src/models/ConsumerRegistry.tests.ts:2` importa Vitest; el manifest de Consumer Registry no declara Vitest y su script `test` es un `echo` placeholder. Los tests además están excluidos por `tsconfig.json`. Si se espera ejecutarlos desde el paquete, faltan dependencia de test y script funcional.
- `packages/execution-orchestration/src` importa `node:crypto`, pero su manifest no declara `@types/node`; el tipo de Node no es una dependencia externa de runtime, pero sí puede ser requisito de compilación.
- `packages/system-operations/package.json` define `test: jest` sin declarar Jest en sus dependencias de desarrollo. No se verificó la instalación ni se ejecutaron pruebas.
- No se identificó evidencia estática suficiente para declarar innecesarias otras dependencias; algunos scripts y archivos de prueba son placeholders o están fuera de las carpetas estándar de escaneo.

## Packages Incompletos

### Pertenencia al workspace

PNPM reconoce los 13 directorios con `package.json` encontrados bajo `packages/` y `apps/`. El patrón `packages/*` cubre los manifiestos de primer nivel, `packages/infrastructure/postgres` está incluido explícitamente y `apps/*` cubre Portal. El `workspaces` del manifest raíz enumera esos mismos patrones. El directorio `packages/infrastructure/` por sí mismo no tiene manifest, pero el paquete anidado PostgreSQL sí.

Directorios de primer nivel bajo `packages/` observados sin `package.json`: `context`, `governance-runtime`, `policy-runtime`, `runtime-bridge`, `runtime-contracts`, `sdk`, `system-ai-agent-governance`, `system-ai-agent-orchestration`, `system-ai-memory`, `system-analytics`, `system-capability-registry`, `system-country-deployment`, `system-e2e`, `system-financial-operations`, `system-global-administration`, `system-intelligence-governance`, `system-marketplace`, `system-multi-tenant`, `system-operational-activation`, `system-partner-operator`, `system-revenue`, `system-runtime`, `system-settlement` y `system-subscription`. `packages/infrastructure/` es el contenedor del paquete anidado.

`apps/gateway/` también carece de manifest. Estas carpetas no son paquetes PNPM por el mero hecho de estar bajo los patrones del workspace. No hay base para agregarlas todas automáticamente; los candidatos funcionales a revisar primero son `runtime-contracts` —referenciado por código—, `system-e2e` —contiene pruebas que importan paquetes por rutas de fuente— y `apps/gateway` —referenciado por un alias TS raíz—.

### Configuración TypeScript

- No se encontraron `references` ni opciones `composite: true` en los `tsconfig` de paquetes/apps. La coordinación de builds descansa en Turbo y scripts individuales, no en project references de TypeScript.
- Los paquetes mezclan `module` CommonJS, ESNext y Node16; `moduleResolution` está configurado como `bundler`, `Node16` o se omite. Los targets alternan ES2020 y ES2022. Esto puede ser intencional por runtime, pero no existe una base común o declaración que explique la variación.
- Los `paths` de Consumer Registry, Context Engine, Core Client y Universal Adapter apuntan a fuentes hermanas (`packages/*/src`). Esos imports saltan la API de paquete y, al combinarse con `rootDir: "src"` en varios paquetes, pueden traer archivos externos al root de emisión.
- `apps/portal/tsconfig.json:17-18` usa `"../contracts/..."` y `"../core-client/..."`. Desde `apps/portal`, ambas rutas apuntan a `apps/contracts` y `apps/core-client`, no a `packages/contracts` ni `packages/core-client`; no se encontró ese destino.
- El `tsconfig.json` raíz define aliases para `context/*` y `apps/gateway/*`, pero `packages/context` y `apps/gateway` no tienen manifests. El `files` raíz contiene solo `packages/contracts/src/index.ts`; por tanto, el archivo raíz no configura una compilación completa del monorepo.
- Los `tsconfig.governance.json` usan `rootDir: "../.."` y opciones distintas a los `tsconfig` de build. Son configuraciones de chequeo separadas, no references de proyecto.
- Universal Adapter y Consumer Registry excluyen `*.test.ts` y `*.tests.ts` en sus tsconfig de build. Sus scripts de test son placeholders. Esto no prueba que los tests sean inválidos, pero sí que no participan en el build estándar mostrado.

### Turbo y scripts

- Turbo está declarado en `package.json` raíz (`^1.13.4`) y `turbo.json` usa `pipeline`, formato compatible con Turbo 1. No se ejecutó Turbo.
- `turbo.json:3-4` incluye `globalBuild` y `globalCache`; su validez para la versión Turbo 1 declarada no quedó demostrada mediante una validación de esquema o ejecución. Por la restricción de no ejecutar builds, Turbo no puede certificarse como completamente válido solo con esta auditoría.
- Todos los paquetes con script `build` usan comandos `tsc` sintácticamente normales; algunos especifican el proyecto y otros usan `tsc` por defecto. No se inspeccionó la semántica del binario ejecutado mediante build.
- `system-core-execution-orchestration` tiene solo `typecheck`, no `build`; por tanto, `turbo run build` no lo construye.
- Solo Portal declara `dev`, con un comando placeholder. Los demás paquetes no definen `dev`; `watch` no es seleccionado por `turbo run dev`.
- Solo Execution Orchestration define un script `typecheck`. Los demás no exponen un target uniforme de typecheck.
- Algunos `test` son `echo` placeholders; el script `test` de System Operations requiere Jest sin declararlo localmente.
- Los manifests de Portal, Consumer Registry, Core Client y Contracts incluyen `"workspaces": []`; esta propiedad local no añade miembros a PNPM y es metadata redundante frente al workspace raíz.

## Riesgos

1. **Alto — dirección de dependencia:** Consumer Registry conoce una implementación concreta de PostgreSQL. Refactorizar esa frontera puede afectar API, pruebas de autorización y wiring.
2. **Alto — resolución de código:** los imports directos a `src` y a `runtime-contracts` sin package boundary pueden compilar de manera distinta al publicar, ejecutar fuera del monorepo o emitir `dist`.
3. **Alto — rutas de Contracts:** los repositorios PostgreSQL usan rutas relativas que se resuelven bajo su propio directorio, no bajo `packages/contracts`.
4. **Medio — grafo no reproducible:** dependencias no declaradas en Execution Orchestration/Commercial y nombres `@pzero/*` no resolubles desde el workspace pueden hacer que Turbo no ordene correctamente las tareas o que instalaciones limpias fallen.
5. **Medio — TypeScript heterogéneo:** aliases a fuentes, roots estrechos, resolución de módulos distinta y ausencia de project references elevan el riesgo de diferencias entre chequeo, emisión y consumo.
6. **Medio — targets de Turbo incompletos:** Orchestration no tiene `build`; `dev` y `typecheck` no son targets uniformes y varias pruebas son placeholders.
7. **Compatibilidad:** cambiar nombres de paquetes, exports, paths o la dirección de abstracciones puede afectar importadores internos/externos. Los rangos de versión también varían entre familias: Punto Cero generalmente `0.1.0`, Core Client `0.2.0-next` y Verticales `1.0.0`; no se asume que deban compartir ciclo de release.

## Orden recomendado de corrección

| Orden | Problema y evidencia | Paquete/archivo | Gravedad e impacto | Corrección recomendada (sin ejecutar en esta auditoría) | Depende de |
|---:|---|---|---|---|---|
| 1 | La dirección de las flechas del diagrama no está definida; los manifests y el código discrepan de la cadena objetivo. | Decisión arquitectónica; README/ADR si existe | Alta: puede dirigir correcciones en sentido equivocado. | Acordar si la secuencia expresa dependencia de compilación, llamadas, flujo de datos o despliegue; definir la matriz permitida de dependencias. | Ninguna |
| 2 | `runtime-contracts` tiene código consumidor pero no manifest, y `@pzero/*` no coincide con el workspace. | `packages/runtime-contracts/`; `packages/system-intelligence/package.json` | Alta: consumidor sin frontera/publicación clara. | Decidir si cada referencia es paquete interno o externo; establecer su identidad, API y política de versión antes de cambiar consumidores. No agregar todas las carpetas sin manifiesto. | 1 |
| 3 | PostgreSQL usa imports `../contracts/src/...` calculados dentro de PostgreSQL. | Seis archivos en `packages/infrastructure/postgres/repositories/` | Alta: tipos de Contracts no se resuelven desde la ubicación prevista. | Acordar API pública de Contracts y normalizar imports a dicha API, sin rutas locales inválidas. | 1, 2 |
| 4 | Consumer Registry depende de PostgreSQL y ambos lados tienen acoplamiento en prueba. | `packages/consumer-registry/package.json`; `PostgresAuthorizationResolver.ts`; test E2E de PostgreSQL | Alta: viola inversión de dependencias Core/Infrastructure. | Definir la abstracción/contrato que posee Core y ubicar el wiring de PostgreSQL en el lado de Infrastructure; migrar la prueba de integración a un punto de composición apropiado. | 1, 2, 3 |
| 5 | Orchestration y Commercial importan Contracts/Registry directamente desde `src`, sin declarar todas esas dependencias. | `packages/execution-orchestration/`, `packages/system-commercial/` y sus manifests | Alta: grafo Turbo/manifests incompleto. | Declarar cada dependencia interna validada y consumir las APIs del paquete, no sus carpetas fuente. Confirmar si Orchestration pertenece al grafo Core. | 1-4 |
| 6 | Alias de Portal resuelven rutas bajo `apps/`; los aliases de otros paquetes mapean directamente a fuentes. | `apps/portal/tsconfig.json`; tsconfig de Consumer Registry, Context Engine, Core Client y Universal Adapter | Media-alta: tipos/emisión dependen de rutas internas y algunas ubicaciones son incorrectas. | Corregir targets de Portal y después sustituir aliases de fuentes por exports/declarations o por una estrategia explícita de project references. | 2-5 |
| 7 | Targets Turbo y dependencias de pruebas/typecheck son parciales; `globalBuild`/`globalCache` no están validados; hay tests placeholders y dependencias duplicadas. | Manifests de paquetes; `turbo.json`; raíz `package.json` | Media: ejecución incompleta o configuración no aceptada por Turbo. | Validar las opciones contra el esquema exacto de Turbo instalado; definir targets necesarios; completar scripts/dependencias aprobados y resolver `dependencies`/`peerDependencies` duplicados. | 1-6 |
| 8 | Versiones, módulos TS y directorios sin manifest siguen políticas mixtas. | Manifests y todos los `tsconfig` | Media-baja; puede ser intencional por ciclo/runtime. | Documentar política de versiones y matrices de compilación; clasificar carpetas sin manifest como paquetes, código compartido o material no empaquetable antes de modificar el workspace. | 1-7 |
| 9 | Sin ejecución de build no hay certificación de resolución/emisión. | Workspace completo | Gate final | Cuando se autorice, validar instalación reproducible, orden Turbo, builds y pruebas por paquete, contrastando errores con el baseline. | 1-8 |

## Riesgo de romper compatibilidad

**Alto** para cualquier cambio que altere la dependencia Consumer Registry → PostgreSQL, rutas públicas de imports, nombres de paquetes, exports o el paquete que posee Runtime Contracts. Esos cambios pueden afectar consumidores, pruebas, empaquetado y resolución en una instalación limpia. **Medio** para uniformar `module`, `moduleResolution`, `target`, project references y targets Turbo. **Bajo** para quitar metadata redundante `workspaces: []` una vez confirmado que no la consume ninguna herramienta.

Antes de ejecutar correcciones se deben identificar importadores externos y acordar si los manifests `system-*` y `@pzero/*` son productos diferentes o parte del mismo grafo. Esta auditoría no dispone de evidencia de publicación externa, por lo que no recomienda renombrar paquetes ni consolidar versiones.

## Checklist para cerrar Fase B

- [ ] Aclarar el sentido arquitectónico de la secuencia objetivo y aprobar el grafo permitido.
- [ ] Registrar si Runtime Contracts y cada `@pzero/*` son paquetes internos, externos o referencias obsoletas.
- [ ] Eliminar las rutas de import a Contracts que no resuelven y dejar la API pública de Contracts definida.
- [ ] Eliminar la dependencia de producción Core → Infrastructure; validar por separado los acoplamientos de tests.
- [ ] Declarar todas las dependencias internas realmente usadas, sin duplicarlas entre `dependencies` y `peerDependencies` por accidente.
- [ ] Corregir los aliases de Portal y definir una política uniforme para consumir paquetes TS (exports/types o project references).
- [ ] Clasificar directorios sin manifest; no incorporar directorios experimentales por patrón amplio sin aprobación.
- [ ] Definir targets Turbo necesarios (`build`, `dev`, `typecheck`, `test`) y retirar scripts placeholder de la ruta de certificación.
- [ ] Ejecutar builds/typechecks/tests y confirmar que Turbo ordena el grafo correctamente, cuando esa validación sea autorizada.
- [ ] Revisar compatibilidad de las rutas y nombres de paquete con consumidores externos antes de publicar o fusionar.

**Estado de auditoría:** análisis estático completado. **Fase B no certificable aún** por las violaciones de dependencia y la ambigüedad de la arquitectura objetivo descritas arriba. No se realizó ninguna reparación.
