# Alineación Arquitectónica — Fase B, B3

## Resumen Ejecutivo

Se alinearon los límites autorizados de Context Engine, Universal Adapter y Portal:

- `packages/runtime-contracts` quedó formalizado como el paquete workspace `punto-cero-runtime-contracts`. Sus modelos y esquemas son neutrales y no duplican tipos del paquete `punto-cero-contracts`.
- Se reemplazaron los imports relativos desde Context Engine hacia Contracts, y desde Universal Adapter hacia Consumer Registry y Runtime Contracts, por nombres de paquetes.
- Se retiraron aliases TypeScript que redirigían imports de paquetes hacia carpetas `src`; Portal dejó de apuntar a rutas inexistentes bajo `apps/`.

No se modificó lógica, clases, funciones, tipos, flujos de autorización ni archivos movidos. No se ejecutaron instalaciones, builds, pruebas, migraciones, commits ni push.

**B3 queda parcialmente alineado y no está listo para Block 3.8.** Por decisión indicada antes de los cambios, la inversión Consumer Registry → Infrastructure quedó diferida. También permanecen imports cruzados en paquetes fuera del alcance autorizado y las referencias `@pzero/*` se conservaron como externas sin validar su publicación.

## Problemas corregidos

| Problema | Corrección |
|---|---|
| Runtime Contracts tenía código TypeScript/Python y schemas, pero no identidad de paquete; Adapter lo importaba por ruta relativa. | Se añadió `packages/runtime-contracts/package.json` con nombre `punto-cero-runtime-contracts`, entrada JS y tipos TS. El workspace existente incluye `packages/*`; no fue necesario modificar su configuración. |
| Context Engine importaba Contracts desde `contracts/src` mediante rutas relativas. | Se cambiaron únicamente los especificadores a `punto-cero-contracts`, cuyo index público reexporta los tipos usados. |
| Universal Adapter importaba Consumer Registry desde `consumer-registry/src`. | Se cambiaron los especificadores a `punto-cero-consumer-registry`; el index público reexporta Registry y Authorization Engine. |
| Universal Adapter importaba Runtime Contracts desde `runtime-contracts/typescript`. | Se cambió el especificador a `punto-cero-runtime-contracts`, que resuelve al mismo index TS/JS por medio del nuevo manifest. |
| Los `paths` de Context Engine y Universal Adapter apuntaban directamente a `src` de paquetes dependientes. | Se eliminaron esos aliases; las dependencias se resuelven por el nombre y manifest del workspace. |
| Los `paths` de Portal resolvían `../contracts` y `../core-client` dentro de `apps/`, donde esos paquetes no existen. | Se eliminaron los aliases. Portal ya declara `punto-cero-contracts` y `punto-cero-core-client` como dependencias workspace. No se encontraron imports fuente actuales hacia esos nombres en `apps/portal/src`. |

## Archivos modificados

### Fuentes: solo especificadores de import entre paquetes

- `packages/context-engine/src/governance/CoreProviders.ts`
- `packages/context-engine/src/providers/postgres/PostgresIdentityProvider.ts`
- `packages/context-engine/src/providers/postgres/PostgresMembershipProvider.ts`
- `packages/context-engine/src/providers/postgres/PostgresOrganizationProvider.ts`
- `packages/context-engine/src/providers/postgres/PostgresWorkspaceProvider.ts`
- `packages/context-engine/src/resolver/entitlement.ts`
- `packages/context-engine/src/resolver/license.ts`
- `packages/universal-adapter/src/adapter.ts`
- `packages/universal-adapter/src/consumers/one/ConsumerIdentityResolver.ts`
- `packages/universal-adapter/src/consumers/one/OneConsumerAdapter.ts`
- `packages/universal-adapter/src/consumers/one/OneSystemConnector.ts`
- `packages/universal-adapter/src/transport/AdapterRuntimeMapper.ts`
- `packages/universal-adapter/src/transport/RuntimeBridgeClient.ts`

### Manifests y configuración TypeScript

- `packages/runtime-contracts/package.json` — nuevo manifest del paquete Runtime Contracts.
- `packages/universal-adapter/package.json` — dependencia `punto-cero-runtime-contracts: workspace:*`.
- `packages/context-engine/tsconfig.json` — retirada del alias a Contracts.
- `packages/universal-adapter/tsconfig.json` — retirada de aliases a Contracts y Consumer Registry.
- `apps/portal/tsconfig.json` — retirada de aliases con destinos inexistentes.

La lista anterior describe los cambios de esta tarea; el worktree ya tenía modificaciones y archivos no rastreados antes de B3. No se revirtieron ni se atribuyen aquí a B3.

## Cambios realizados

| Archivo(s) | Import actual antes de B3 | Reemplazo |
|---|---|---|
| `CoreProviders.ts`; los cuatro `Postgres*Provider.ts`; `resolver/entitlement.ts`; `resolver/license.ts` | `../../../contracts/src...` o `../../../../contracts/src/...` | `punto-cero-contracts` |
| `universal-adapter/src/adapter.ts` | `../../consumer-registry/src` y `../../consumer-registry/src/authorization` | Ambos módulos se consumen desde `punto-cero-consumer-registry` |
| `ConsumerIdentityResolver.ts`; `OneConsumerAdapter.ts` | `../../../../consumer-registry/src` | `punto-cero-consumer-registry` |
| `OneSystemConnector.ts`; `AdapterRuntimeMapper.ts`; `RuntimeBridgeClient.ts` | `../../../../runtime-contracts/typescript` o `../../../runtime-contracts/typescript` | `punto-cero-runtime-contracts` |

Los imports siguen seleccionando las mismas interfaces, clases o modelos: Contracts los reexporta desde `src/index.ts` y `src/foundation/index.ts`; Consumer Registry reexporta Authorization y Registry desde su index; Runtime Contracts conserva `typescript/index.ts` y `typescript/index.js` como entradas. Los cambios de configuración evitan que TypeScript o Portal salten esas fronteras hacia rutas fuente privadas.

**Confirmación de alcance:** en fuentes solo se cambiaron especificadores de import cruzados en Context Engine y Universal Adapter. No se alteró lógica, tipos, nombres exportados, clases, funciones, comportamiento ni estructura de archivos.

## Razón arquitectónica

- Los consumidores deben depender de paquetes del workspace mediante sus nombres, no conocer rutas internas `src`.
- Runtime Contracts describe estructuras neutrales compartidas entre System Runtime y Universal Adapter; mantenerlo separado de Contracts evita mezclar contratos de runtime/puente con contratos base de Core.
- El nombre nuevo sigue el esquema de paquetes Punto Cero existente (`punto-cero-*`). No se renombraron los paquetes actuales a `@pzero/*`.
- Portal consume los nombres declarados en su manifest y no debe resolver paquetes vecinos bajo `apps/`.
- Se quitaron solo los aliases afectados; no se hizo una normalización general de TypeScript.

## Problemas pendientes

1. **Consumer Registry → PostgreSQL Infrastructure permanece.** `packages/consumer-registry/package.json` mantiene la dependencia `punto-cero-infrastructure-postgres`; `PostgresAuthorizationResolver.ts` importa sus tipos de repositorio y contratos desde rutas relativas. La inversión no se corrigió según la decisión de diferir el resolver. Esto viola la separación Core/Infrastructure.
2. **Quedan imports relativos cruzados fuera del alcance autorizado:** Consumer Registry → Contracts; Execution Orchestration → Contracts/Consumer Registry; PostgreSQL tests → Contracts/Consumer Registry; System Commercial → Contracts. Se listan en la auditoría B2. No se cambiaron en esta etapa.
3. **Quedan rutas incorrectas en repositorios PostgreSQL:** sus imports `../contracts/src/...` se resuelven dentro de `packages/infrastructure/postgres/contracts`, no dentro de `packages/contracts`.
4. **`@pzero/*` no coincide con los nombres locales del workspace.** Se conservaron, según la decisión recibida, como dependencias potencialmente externas. No se comprobó el registry externo ni se mapearon nombres sin equivalencia inequívoca.
5. **No se validó compilación ni empaquetado.** No se ejecutaron builds por restricción; la resolución de tipos desde los paquetes y el orden de Turbo requieren una validación posterior autorizada.

Por lo tanto, siguen existiendo imports cruzados relativos y desviaciones de capas en el monorepo. B3 no satisface todavía el criterio global “no existen imports relativos cruzando paquetes”.

## Riesgos

- El paquete Runtime Contracts usa sus archivos existentes como entradas (`typescript/index.ts` para tipos y `typescript/index.js` para ejecución). No se construyó ni se probó la resolución de esos entrypoints.
- Los consumidores de `punto-cero-contracts` y `punto-cero-consumer-registry` usarán sus entradas públicas configuradas en los manifests; sin build no se confirmó que los artefactos `dist` estén presentes.
- Mantener Consumer Registry acoplado a PostgreSQL deja el riesgo arquitectónico principal abierto.
- La disponibilidad de los paquetes externos `@pzero/*` no está comprobada.
- El worktree preexistente contiene cambios locales. Los archivos fuente editados estaban modificados o no rastreados; se preservó su contenido funcional y solo se reemplazaron los imports indicados.

## Estado después de B3

| Criterio | Estado |
|---|---|
| Runtime Contracts tiene ubicación/identidad arquitectónica | **Alineado** como paquete `punto-cero-runtime-contracts`; incluido por `packages/*`. |
| Imports relativos cruzados eliminados en Context Engine y Universal Adapter | **Alineado** para los imports listados. |
| No existen imports relativos cruzando paquetes en todo el workspace | **Pendiente**; quedan los casos descritos. |
| Dependencias respetan las capas | **Pendiente**; Consumer Registry sigue dependiendo de Infrastructure PostgreSQL. |
| `@pzero/*` coincide con paquetes locales reales | **No verificable / pendiente**; se conservaron como externas. |
| Portal no apunta a rutas inexistentes | **Alineado**; sus aliases a `apps/contracts` y `apps/core-client` se retiraron. |
| No se introdujeron funcionalidades | **Cumplido**; solo manifest, dependencia, imports y aliases. |
| Preparación para Block 3.8 | **No certificada**; faltan decisiones y validación. |

**Resultado:** B3 está parcialmente aplicado, pero no puede declararse terminado ni autoriza el avance a Block 3.8.

## Recomendación para continuar hacia Block 3.8

Antes de cerrar B3:

1. Diseñar y aprobar la inversión de dependencias del resolver de autorización, con puertos neutrales y una ubicación de composición compatible con Core → Infrastructure. Mantener el comportamiento y acordar explícitamente qué archivos puede modificar esa reparación.
2. Autorizar la corrección mecánica de los imports cruzados restantes en Consumer Registry, Execution Orchestration, PostgreSQL tests/repositories y System Commercial, declarando sus dependencias workspace correspondientes.
3. Confirmar si las dependencias `@pzero/*` son paquetes publicados externos o deben mapearse a paquetes locales. No renombrar paquetes sin esa evidencia.
4. Ejecutar validación de build/resolución por paquete y de Turbo solo cuando se autorice explícitamente.

No avanzar a Block 3.8 hasta cerrar esos puntos y documentar su evidencia.
