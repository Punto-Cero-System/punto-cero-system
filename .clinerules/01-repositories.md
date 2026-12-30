# 01 — Repositorios oficiales

## Inventario

Organización GitHub: `Punto-Cero-System`.

| # | Repositorio | URL oficial |
|---|-------------|-------------|
| 1 | punto-cero-system | https://github.com/Punto-Cero-System/punto-cero-system |
| 2 | punto-cero-system-core | https://github.com/Punto-Cero-System/punto-cero-system-core |
| 3 | punto-cero-platform-infrastructure | https://github.com/Punto-Cero-System/punto-cero-platform-infrastructure |
| 4 | punto-cero-governance | https://github.com/Punto-Cero-System/punto-cero-governance |
| 5 | punto-cero-system-ai | https://github.com/Punto-Cero-System/punto-cero-system-ai |
| 6 | punto-cero-one | https://github.com/Punto-Cero-System/punto-cero-one |
| 7 | punto-cero-legal | https://github.com/Punto-Cero-System/punto-cero-legal |
| 8 | punto-cero-medical | https://github.com/Punto-Cero-System/punto-cero-medical |
| 9 | punto-cero-business | https://github.com/Punto-Cero-System/punto-cero-business |

## Reglas

1. Antes de cualquier trabajo: `git fetch --prune` en el repositorio afectado.
2. Seleccionar la referencia de trabajo más reciente publicada y verificada (priorizar ramas `sync/*` y commits funcionales publicados).
3. No modificar `main` directamente. Crear ramas de trabajo autorizadas con prefijo descriptivo (`chore/`, `fix/`, `feat/`, `sync/`).
4. Verificar el SHA remoto tras cada push (`git ls-remote origin <rama>`).
5. No force push, no eliminar ramas sin autorización.
6. El clon local de un repositorio debe apuntar al remote oficial de `Punto-Cero-System`. Si el remote apunta a otra organización, corregirlo con autorización (ver `CURRENT_STATE.md`, hallazgo `punto-cero-legal`).

## Convención de ramas observada

- `main` — estado canónico publicado.
- `sync/<repositorio>-<fecha>` — sincronizaciones de contexto/evidencia.
- `development/<tema>-<agente>` — líneas de trabajo de agentes (Codex, ChatGPT).
- `migration/*`, `runtime/*`, `emergent/*` — flujos específicos aprobados.
