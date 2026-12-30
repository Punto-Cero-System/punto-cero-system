# CURRENT_STATE.md — Estado vigente del ecosistema

**Última actualización:** 2026-12-30 (auditoría CLINE-00)
**Método:** `git fetch --prune` + `git ls-remote` sobre los nueve repositorios oficiales.

## Matriz de repositorios

| # | Repositorio | Remote origin | Rama local | SHA local | SHA remoto (rama local) | Estado |
|---|-------------|---------------|------------|-----------|------------------------|--------|
| 1 | punto-cero-system | ✅ `Punto-Cero-System/punto-cero-system.git` | `sync/system-2026-12-28` | `f89ea4da` | `f89ea4da` | Cambios pendientes (artefactos build) |

Rama de trabajo publicada (CLINE-00): `chore/agent-protocol-cline00` → SHA `f7f23b5` (verificado en remoto el 2026-12-30).
| 2 | punto-cero-system-core | ✅ correcto | `sync/system-core-2026-12-28` | `a8792d78` | `a8792d78` | `.vscode/` sin trackear |
| 3 | punto-cero-platform-infrastructure | ✅ correcto | `sync/infrastructure-2026-12-28` | `0988ec19` | `0988ec19` | Limpio |
| 4 | punto-cero-governance | ✅ correcto | `sync/governance-2026-12-28` | `04c3cd34` | `04c3cd34` | Limpio |
| 5 | punto-cero-system-ai | ✅ correcto | `main` | `d9f879d1` | `d9f879d1` | Limpio |
| 6 | punto-cero-one | ✅ correcto | `sync/one-2026-12-28` | `15deb07a` | `15deb07a` | Limpio |
| 7 | punto-cero-medical | ✅ remote `institutional` → URL correcta | `sync/medical-2026-12-28` | `84b708ee` | `84b708ee` | Limpio |
| 8 | punto-cero-business | ✅ correcto | `sync/business-2026-12-28` | `593116a0` | `593116a0` | `.next/`, `frontend/tests/tsc.log` sin trackear |
| 9 | punto-cero-legal | ⚠️ apunta a `punto7cero7-arch/punto-cero-legal.git` (org incorrecta) | `main` (local `5e29ece8`) | — | Oficial: `main=80b1ef6e`, `sync/legal-2026-12-28=4f97fe58` | **DISCREPANCIA DE REMOTE** |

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

## Estado de cambios pendientes en `punto-cero-system`

- Eliminados en worktree (build): `.turbo/cookies/*.cookie`.
- Modificados (build): `.turbo/turbo-build.log` y `packages/*/.turbo/turbo-build.log`, `apps/portal/.turbo/turbo-build.log`.
- Sin trackear: `.turbo/cache/`, `.turbo/daemon/`, `.turbo` de varios paquetes, `portal-build.log`, y una copia local `punto-cero-platform-infrastructure/` (directorio de trabajo, no debe commitearse en el monorepo).
- `.gitignore` mínimo (solo Python/venv): los artefactos `.turbo/*.log` están trackeados en git. Pendiente limpiar higiene de build.

## Hallazgo: clon local de `punto-cero-legal`

- Ruta: `c:\Users\darwi\Proyecto PC Legal\punto-cero-legal`.
- Remote actual: `https://github.com/punto7cero7-arch/punto-cero-legal.git` (organización incorrecta).
- El repositorio oficial `Punto-Cero-System/punto-cero-legal` existe y tiene ramas `main`, `sync/legal-2026-12-28`, `development/*`.
- Acción recomendada (requiere autorización): realinear el remote local al org oficial o clonar el repositorio oficial.

## Workflows CI

- `punto-cero-system`: sin `.github/workflows` (el directorio `.github` solo contiene `modernize/.runtime/agent-hooks`).
- `punto-cero-system-core`, `punto-cero-platform-infrastructure`, `punto-cero-system-ai`: sí contienen `.github/workflows`.
- Gobernanza, medical, business, one, legal: sin workflows detectados en el clon local.
