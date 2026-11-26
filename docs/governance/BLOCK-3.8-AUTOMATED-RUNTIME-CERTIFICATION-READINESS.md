# Block 3.8 — Automated Runtime Certification Readiness

**Fecha:** 2026-11-04  
**Repositorio:** `C:\Users\darwi\punto-cero-system`  
**Área:** Authorization Runtime / PostgreSQL Infrastructure

## Clasificación

**BLOCKED_BY_MISSING_REPOSITORY**

La ejecución técnica de autorización y las pruebas PostgreSQL pasan, pero todavía no se certifica el gobierno completo de las decisiones: las reglas de autorización y las asignaciones de consumers utilizadas para permitir el flujo ALLOW no provienen de fuentes persistidas en PostgreSQL.

## Evidencia técnica

| Prueba / validación | Comando o alcance | Resultado |
|---|---|---|
| Conexión PostgreSQL | `packages/infrastructure/postgres/node_modules/.bin/vitest.cmd run packages/infrastructure/postgres/tests/connection.test.ts` | PASS — 1 archivo, 5/5 tests; pool, `SELECT 1` y cierre validados contra `punto_cero_system` en PostgreSQL 16.15. |
| Certificación E2E de autorización | `packages/infrastructure/postgres/node_modules/.bin/vitest.cmd run packages/infrastructure/postgres/tests/e2e-authorization-certification.test.ts` | PASS — 1 archivo, 5/5 tests; se ejecutó después de pasar la prueba de conexión. |
| TypeScript enfocado | `tsc --noEmit --target ES2022 --module commonjs --moduleResolution node --strict --esModuleInterop --skipLibCheck` sobre el resolver y el test E2E | PASS — exit code 0. |
| Disponibilidad de Vitest | Ejecutable local del paquete PostgreSQL | PASS — Vitest 5.1.0 disponible y utilizado en las pruebas anteriores. |

El E2E consulta y persiste en PostgreSQL las entidades cubiertas por los repositories, incluyendo grants y eventos de auditoría. Usa una regla de autorización y un `ConsumerAssignmentResolver` de prueba en memoria. Las correcciones temporales de fixtures se revierten al finalizar la prueba.

**Nota sobre instalación:** el reporte de Block 3.7 registra que `pnpm install` completo en el workspace falló por dependencias privadas que retornan 404. La instalación aislada del paquete PostgreSQL y el Vitest local sí funcionaron. Por tanto, el estado PASS de tooling en esta matriz se refiere al tooling local del paquete, no a una instalación integral del monorepo.

## Matriz de componentes

| Componente | Estado |
|---|---|
| PostgreSQL runtime | PASS |
| Vitest tooling | PASS — disponible localmente en el paquete PostgreSQL |
| Resolver execution | PASS |
| AuthorizationEngine | PASS — ejercitado por el E2E; sin modificaciones |
| Repository integration | PASS — integración técnica consultada y persistida contra PostgreSQL |
| Persistent policies | MISSING |
| Persistent assignments | MISSING |
| Full runtime certification | BLOCKED |

## Alcance y limitación de la evidencia

El sistema actualmente demuestra capacidad de autorización: el resolver integra repositories PostgreSQL con `AuthorizationEngine`, y los escenarios E2E ejecutados pasan. Sin embargo, demostrar el flujo técnico no equivale a demostrar gobierno completo. Las fuentes que determinan la regla de autorización y la asignación del consumer no están persistidas en PostgreSQL; el escenario ALLOW las inyecta desde memoria.

En consecuencia, el E2E actual no prueba que una decisión ALLOW pueda derivarse íntegramente de autoridades persistidas y gobernadas por el sistema. No se clasifica como `AUTOMATED_RUNTIME_VALIDATED`.

## Componentes faltantes y siguiente paso

Antes de aprobar Block 3.8, definir e implementar —en un bloque posterior autorizado— una fuente persistente para:

1. **Authorization Policies:** almacenamiento y resolución durable de políticas/reglas consumidas por el engine.
2. **Consumer Assignments:** almacenamiento y consulta de asignaciones autorizadas de consumers.

El diseño debe preservar los contratos públicos y la integración existente con `AuthorizationEngine`. Este reporte no crea tablas ni migraciones y no prescribe cambios de esquema; esos deben planificarse y aprobarse como trabajo separado. Después de disponer de ambas fuentes persistentes, repetir la certificación con datos PostgreSQL y evidencia de que las decisiones no dependen de reglas o assignments inyectados en memoria.

## Archivos

Creado únicamente:

- `docs/governance/BLOCK-3.8-AUTOMATED-RUNTIME-CERTIFICATION-READINESS.md`
