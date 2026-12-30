# 03 — Protocolo de ejecución de tareas

Secuencia obligatoria para cada tarea de implementación:

1. **Estado remoto** — `git fetch --prune` en los repositorios afectados.
2. **Sincronización** — seleccionar las referencias autorizadas (priorizar ramas `sync/*` funcionales y verificadas).
3. **Contexto** — recuperar `AGENTS.md`, `.clinerules/`, `PROJECT_CONTEXT.md`, `CURRENT_STATE.md`, `TASK_REGISTRY.md`, `DECISION_LOG.md`, `NEXT_ACTIONS.md`.
4. **Objetivo y criterios de aceptación** — definirlos explícitamente antes de implementar.
5. **Registro inicial** — anotar rama y SHA iniciales en `TASK_REGISTRY.md`.
6. **Rama de trabajo** — crear rama autorizada; nunca trabajar directamente en `main`.
7. **Implementación** — cambios reales, mínimos y coherentes con la arquitectura aprobada.
8. **Compilación y pruebas** — ejecutar builds, typechecks y tests; registrar resultados reales.
9. **Seguridad y contrato** — revisar secretos, controles y compatibilidad contractual.
10. **Actualizar contexto** — reflejar el nuevo estado en `CURRENT_STATE.md`, `DECISION_LOG.md`, `TASK_REGISTRY.md`.
11. **Evidencias** — generar reportes verificables en `reports/` o `docs/reports/`.
12. **Commit** — commits coherentes, mensajes descriptivos, sin artefactos innecesarios.
13. **Push** — publicar la rama en GitHub.
14. **Verificación remota** — confirmar que el SHA remoto coincide con el commit publicado.
15. **GitHub Actions** — consultar el estado de los workflows de la rama publicada.
16. **Informe final** — según el formato de `05-reporting.md`.

## Reglas de estado

- No declarar PASS si las pruebas necesarias no fueron ejecutadas.
- No declarar una tarea publicada si el SHA remoto no fue verificado.
- No acumular fases completas sin publicar.
- No usar archivos ZIP como mecanismo de transferencia.
- Si el push falla, intentar resolver el bloqueo de forma segura y documentar el resultado.
