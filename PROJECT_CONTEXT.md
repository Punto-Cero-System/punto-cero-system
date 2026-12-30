# PROJECT_CONTEXT.md — Punto Cero System

**Última actualización:** 2026-12-30
**Fuente:** `docs/governance/SYSTEM-CONSTITUTION.md` y documentos de `docs/`.

## 1. Ecosistema

Punto Cero System es la plataforma común (System L1) del ecosistema. Define y gobierna contratos/capacidades transversales: identidad, autenticación, organización, tenant, workspace, autorización, capabilities, licencias, entitlements, gateway, registro de consumidores, auditoría transversal y notificaciones.

**Consumidores L2 independientes:** Legal, Medical, Business. Cada uno conserva sus datos, reglas y procesos de dominio.
**Producto comercial:** One (producto de System, consume autoridades universales de System).
**System AI:** Darwin, proyecto que deberá integrarse mediante contratos y límites de autoridad explícitos.

## 2. Monorepo principal (`punto-cero-system`)

- Stack: pnpm workspace + Turborepo (`packageManager: pnpm@11.3.0`, Node >= 22 < 25).
- `packages/*` — paquetes: contracts, core-client, context-engine, consumer-registry, runtime-bridge, runtime-contracts, runtime-services, universal-adapter, identity-adapters, identity-universal-contract, system-intelligence, system-operations, system-production, system-commercial, system-control-plane, sdk, infrastructure/postgres.
- `apps/*` — aplicaciones: portal, system-runtime.
- `backend/` y `consumers/` — directorios de soporte existentes.

## 3. Arquitectura y límites (resumen)

- **Universal Access Layer** — autenticación/sesión; solicita a System Core la resolución de identidad y decisiones de autorización.
- **Universal Adapter Layer** — frontera común de traducción de contratos; no es un sistema de login ni emite autoridad de Core.
- La secuencia de autoridad es: usuario → Universal Access Layer → System Core L1.
- La secuencia de integración es: decisión/contexto autorizado de Core → Universal Adapter Layer → consumidor o System AI.
- Un gateway, runtime bridge o adaptador no adquiere autoridad de identidad/autorización por transportar solicitudes.

## 4. Contratos y gobernanza

- Referencia normativa: `docs/governance/SYSTEM-CONSTITUTION.md`.
- Contratos API documentados en `docs/contracts/`.
- Decisiones registradas en `DECISION_LOG.md`.
- Todo cambio a un contrato compartido requiere revisión de System y de los consumidores afectados.

## 5. Repositorios oficiales

Ver `.clinerules/01-repositories.md` (inventario completo de los nueve repositorios de la organización `Punto-Cero-System`).
