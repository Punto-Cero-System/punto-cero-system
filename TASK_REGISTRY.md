# TASK_REGISTRY.md — Registro de tareas

Registro de tareas ejecutadas por agentes. Cada tarea registra: ID, objetivo, repositorios, ramas, SHA inicial/final, estado y dictamen.

| ID | Objetivo | Repositorios | Rama | SHA inicial → final | Estado | Dictamen |
|----|----------|--------------|------|---------------------|--------|----------|
| CLINE-00 | Auditoría de los 9 repos, verificación de conectividad, establecimiento del protocolo permanente de agentes y publicación de configuración autorizada | punto-cero-system (+ auditoría de los 9) | `chore/agent-protocol-cline00` | `f89ea4da` → `f7f23b5` | COMPLETADA | PASS |
| CLINE-02 | Recuperación del baseline técnico B1-CLOSURE-03, realineación del contexto, clon oficial de Legal, extensión del protocolo a los 9 repos y publicación de contexto/configuración | Los 9 repositorios | `development/cline-02-baseline` | baselines acreditados → commits por repo (ver `reports/CLINE-02-FINAL-REPORT.md`) | COMPLETADA | PASS |

## Reglas de uso

1. Registrar la tarea antes de comenzar (ID, objetivo, SHA inicial).
2. Actualizar SHA final y dictamen al publicar el informe.
3. No reutilizar IDs.
4. Las tareas completadas se conservan para trazabilidad.
