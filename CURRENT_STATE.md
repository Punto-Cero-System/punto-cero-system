# CURRENT_STATE.md — Estado vigente del ecosistema

**Última actualización:** 2026-12-30 (CLINE-02 · baseline técnico B1-CLOSURE-03)
**Método:** `git fetch --prune` + `git ls-remote` + `git merge-base --is-ancestor` sobre los nueve repositorios oficiales.

## Baseline técnico acreditado (B1-CLOSURE-03)

| # | Repositorio | Rama funcional acreditada | SHA acreditado | HEAD remoto de la rama | Relación |
|---|-------------|---------------------------|----------------|------------------------|----------|
| 1 | punto-cero-system | `development/runtime-04-chatgpt` | `001d4727` | `c8ea7fca` (commit del informe) | acreditado es ancestro de HEAD ✅ |
| 2 | punto-cero-system-core | `development/core-03-chatgpt` | `9bf013b4` | `9bf013b4` | igual ✅ |
| 3 | punto-cero-platform-infrastructure | `development/infrastructure-15-chatgpt` | `65988410` | `65988410` | igual ✅ |
| 4 | punto-cero-governance | `development/governance-10-chatgpt` | `ce281aed` | `ce281aed` | igual ✅ |
| 5 | punto-cero-system-ai | `development/system-ai-11-chatgpt` | `667e609a` | `667e609a` | igual ✅ |
| 6 | punto-cero-one | `development/one-03-chatgpt` | `a62f4721` | `a62f4721` | igual ✅ |
| 7 | punto-cero-legal | `development/legal-04-chatgpt` | `94499df3` | `94499df3` | igual ✅ |
| 8 | punto-cero-medical | `development/medical-03-chatgpt` | `544d6066` | `544d6066` | igual ✅ |
| 9 | punto-cero-business | `development/business-03-chatgpt` | `56eb2cc0` | `56eb2cc0` | igual ✅ |

Ramas funcionales verificadas vía `ls-remote` y ancestría confirmada con `merge-base --is-ancestor` (exit 0) el 2026-12-30.

## Baseline seleccionado para CLINE-02

- Se selecciona para cada repositorio el tip de la rama funcional acreditada (en System, `c8ea7fca`, que contiene el SHA funcional `001d4727` y el commit del informe `B1-CLOSURE-03-FINAL-REPORT.md`).
- Las ramas `development/b1-closure-03-*` se conservan intactas como ramas históricas de evidencia:
  - En ai (`9af40f94`), medical (`0c055e75`) y business (`51db29be`) son descendientes del SHA acreditado (agregan docs/CI/regresiones).
  - En system (`56e393e7`), core (`c6d0ef12`), infra (`63b515e9`), governance (`5865c1ec`) y one (`a3d1c55e`) son líneas divergentes (no contienen el SHA acreditado).

## Rama de trabajo CLINE-02

- Rama `development/cline-02-baseline` creada en los 9 repositorios a partir de los baselines verificados (worktrees en `c:\Users\darwi\.wt-cline02\<repo>`).

## Hallazgo resuelto: `punto-cero-legal`

- Clon oficial creado en `c:\Users\darwi\punto-cero-legal` (origin = `Punto-Cero-System/punto-cero-legal.git`, HEAD `main`=`80b1ef6e`).
- Clon histórico conservado intacto en `c:\Users\darwi\Proyecto PC Legal\punto-cero-legal` (remote `punto7cero7-arch`).
- Todas las operaciones futuras de Legal deben usar el clon oficial.

## SHAs de `main` en remoto (referencia)

| Repositorio | SHA de `main` |
|-------------|---------------|
| punto-cero-system | `613c2660` |
| punto-cero-system-core | `e9a96433` |
| punto-cero-platform-infrastructure | `75644e7f` |
| punto-cero-governance | `53d6f6fa` |
| punto-cero-system-ai | `d9f879d1` |
| punto-cero-one | `0536c0d4` |
| punto-cero-medical | `2be075ba` |
| punto-cero-business | `79f940df` |
| punto-cero-legal | `80b1ef6e` |

## Estado de cambios pendientes en el repositorio de trabajo principal

- El checkout principal de `punto-cero-system` (rama `chore/agent-protocol-cline00`) conserva cambios preexistentes de build (`.turbo/*`, logs y directorio `punto-cero-platform-infrastructure/` sin trackear). No fueron modificados por CLINE-00 ni CLINE-02.

## Workflows CI

- `punto-cero-system`: workflows activos en ramas development (`runtime-ci.yml`, `b1-runtime-container.yml`, etc.).
- `punto-cero-system-core`, `punto-cero-platform-infrastructure`, `punto-cero-system-ai`, `punto-cero-one`, `punto-cero-legal`, `punto-cero-medical`, `punto-cero-business`: contienen workflows en sus clones.
- `punto-cero-governance`: sin `.github/workflows` detectado.
