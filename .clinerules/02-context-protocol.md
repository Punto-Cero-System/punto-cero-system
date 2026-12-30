# 02 — Protocolo de contexto compartido

La continuidad entre ChatGPT, Cline y Codex se mantiene con los siguientes archivos en la raíz de `punto-cero-system`:

| Archivo | Contenido |
|---------|-----------|
| `AGENTS.md` | Reglas universales de agentes. |
| `PROJECT_CONTEXT.md` | Arquitectura, productos, contratos y límites del ecosistema. |
| `CURRENT_STATE.md` | Estado vigente: ramas, SHAs, cambios pendientes por repositorio. |
| `TASK_REGISTRY.md` | Registro de tareas con estado y responsable. |
| `DECISION_LOG.md` | Decisiones arquitectónicas y operativas (formato ADR ligero). |
| `NEXT_ACTIONS.md` | Acciones pendientes, recomendadas y bloqueadas. |
| `reports/` | Evidencias verificables de ejecuciones. |
| `docs/` | Documentación de arquitectura, contratos, gobernanza, seguridad, roadmap y reportes de fases. |

## Reglas

1. Todo cambio de contexto debe ser publicado en GitHub; nunca dejar contexto solo en local.
2. Actualizar `CURRENT_STATE.md` al finalizar cada tarea que altere ramas o SHAs.
3. Registrar en `TASK_REGISTRY.md` cada tarea con: ID, objetivo, repositorios, ramas, SHA inicial/final, estado.
4. Registrar en `DECISION_LOG.md` decisiones con: fecha, contexto, decisión, consecuencias y autorización.
5. Evitar duplicar documentación: buscar en `docs/` antes de crear nuevos documentos.
6. Referencia arquitectónica obligatoria: `docs/governance/SYSTEM-CONSTITUTION.md` (límites de autoridad entre System L1 y consumidores L2).
7. Nunca publicar secretos, credenciales ni archivos de entorno privados (`*.env`, `*.local`, tokens).
