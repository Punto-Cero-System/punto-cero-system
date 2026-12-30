# DECISION_LOG.md — Registro de decisiones

Formato: fecha | decisión | contexto | consecuencias | autorización.

---

## D-2026-12-30-01 — Establecer protocolo permanente de agentes en `punto-cero-system`

- **Fecha:** 2026-12-30
- **Decisión:** Crear y publicar en el repo central los archivos `AGENTS.md`, `.clinerules/`, `PROJECT_CONTEXT.md`, `CURRENT_STATE.md`, `TASK_REGISTRY.md`, `DECISION_LOG.md`, `NEXT_ACTIONS.md` y `reports/CLINE-00-EXECUTION-REPORT.md`, sin modificar funcionalidad comercial ni despliegues.
- **Contexto:** CLINE-00 (protocolo maestro). No existían archivos equivalentes en el repositorio central; la continuidad entre ChatGPT, Cline y Codex requiere contexto compartido publicado en GitHub.
- **Consecuencias:** GitHub pasa a ser la fuente oficial del protocolo de agentes. Otros agentes deben leer estos archivos antes de operar. El alcance se limita a `punto-cero-system`; el despliegue del protocolo a los otros 8 repos queda pendiente de autorización (ver `NEXT_ACTIONS.md`).
- **Autorización:** mandato CLINE-00 (configuración autorizada; sin cambios comerciales ni productivos).

## D-2026-12-30-02 — Rama de trabajo `chore/agent-protocol-cline00`

- **Fecha:** 2026-12-30
- **Decisión:** Publicar los cambios de configuración en la rama `chore/agent-protocol-cline00` (derivada de `f89ea4da`), sin tocar `main` ni la rama `sync/system-2026-12-28`.
- **Contexto:** Reglas de seguridad del protocolo: no modificar `main`, mantener ramas independientes.
- **Consecuencias:** Cambio no destructivo; revisable y reversible mediante PR.
- **Autorización:** mandato CLINE-00.

## D-2026-12-30-03 — No commitear artefactos de build ni la copia local `punto-cero-platform-infrastructure/`

- **Fecha:** 2026-12-30
- **Decisión:** El commit de CLINE-00 incluye únicamente los archivos de protocolo/contexto; se excluyen `.turbo/*`, logs de build y el directorio `punto-cero-platform-infrastructure/`.
- **Contexto:** Higiene de repositorio y regla de "no publicar artefactos innecesarios".
- **Consecuencias:** El worktree conserva sus cambios preexistentes sin alteración.
- **Autorización:** mandato CLINE-00 (preservar trabajo existente).

## D-2026-12-30-04 — Hallazgo `punto-cero-legal`: remote apunta a org incorrecta

- **Fecha:** 2026-12-30
- **Decisión:** NO corregir el remote del clon local de `punto-cero-legal` en esta ejecución; registrarlo como bloqueo/acción recomendada.
- **Contexto:** El clon local `c:\Users\darwi\Proyecto PC Legal\punto-cero-legal` apunta a `punto7cero7-arch`. El repositorio oficial `Punto-Cero-System/punto-cero-legal` existe (`main=80b1ef6e`, `sync/legal-2026-12-28=4f97fe58`). Corregir remotes o sustituir el clon puede alterar ramas locales existentes; requiere autorización.
- **Consecuencias:** La sincronización del repo legal debe coordinarse antes de la próxima tarea que lo intervenga.
- **Autorización:** pendiente.
