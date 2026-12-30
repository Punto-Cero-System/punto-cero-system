# DECISION_LOG.md — Registro de decisiones

Formato: fecha | decisión | contexto | consecuencias | autorización.

---

## D-2026-12-30-01 — Establecer protocolo permanente de agentes en `punto-cero-system`

- **Fecha:** 2026-12-30
- **Decisión:** Crear y publicar en el repo central los archivos `AGENTS.md`, `.clinerules/`, `PROJECT_CONTEXT.md`, `CURRENT_STATE.md`, `TASK_REGISTRY.md`, `DECISION_LOG.md`, `NEXT_ACTIONS.md` y `reports/CLINE-00-EXECUTION-REPORT.md`, sin modificar funcionalidad comercial ni despliegues.
- **Contexto:** CLINE-00 (protocolo maestro). No existían archivos equivalentes en el repositorio central.
- **Consecuencias:** GitHub pasa a ser la fuente oficial del protocolo de agentes.
- **Autorización:** mandato CLINE-00.

## D-2026-12-30-02 — Rama de trabajo `chore/agent-protocol-cline00`

- **Fecha:** 2026-12-30
- **Decisión:** Publicar los cambios de configuración en la rama `chore/agent-protocol-cline00`, sin tocar `main` ni ramas existentes.
- **Contexto:** Reglas de seguridad del protocolo.
- **Consecuencias:** Cambio no destructivo.
- **Autorización:** mandato CLINE-00.

## D-2026-12-30-03 — No commitear artefactos de build ni la copia local `punto-cero-platform-infrastructure/`

- **Fecha:** 2026-12-30
- **Decisión:** El commit de CLINE-00 incluye únicamente los archivos de protocolo/contexto.
- **Consecuencias:** El worktree conserva sus cambios preexistentes.
- **Autorización:** mandato CLINE-00.

## D-2026-12-30-04 — Hallazgo `punto-cero-legal`: remote apunta a org incorrecta

- **Fecha:** 2026-12-30
- **Decisión:** CLINE-00 no corrigió el remote del clon histórico; se registró como acción.
- **Consecuencias:** Resuelto en CLINE-02 (ver D-2026-12-30-06).
- **Autorización:** pendiente en CLINE-00; resuelto en CLINE-02.

---

## D-2026-12-30-05 — Selección del baseline técnico B1-CLOSURE-03

- **Fecha:** 2026-12-30
- **Decisión:** Para cada repositorio, el baseline funcional es el tip de la rama `development/*-chatgpt` acreditada (System: `c8ea7fca`, que incluye el SHA funcional `001d4727` y el commit del informe). No se selecciona por fecha; se verificó ascendencia con `merge-base --is-ancestor`.
- **Contexto:** ChatGPT detectó que CLINE-00 usó ramas de sincronización del 28/12 anteriores al cierre técnico B1 (38/41 criterios). Las ramas `development/b1-closure-03-*` se conservan intactas como evidencia.
- **Consecuencias:** El contexto de agentes se realinea al estado técnico vigente acreditado.
- **Autorización:** mandato CLINE-02.

## D-2026-12-30-06 — Creación del clon oficial de `punto-cero-legal`

- **Fecha:** 2026-12-30
- **Decisión:** Clonar `Punto-Cero-System/punto-cero-legal` en `c:\Users\darwi\punto-cero-legal` (origin oficial). Conservar intacto el clon histórico en `Proyecto PC Legal\punto-cero-legal`.
- **Contexto:** El clon existente apuntaba a la org `punto7cero7-arch`.
- **Consecuencias:** Todas las operaciones futuras de Legal usarán el clon oficial.
- **Autorización:** mandato CLINE-02, FASE 3.

## D-2026-12-30-07 — Rama de trabajo `development/cline-02-baseline`

- **Fecha:** 2026-12-30
- **Decisión:** Publicar contexto/configuración en la rama `development/cline-02-baseline` en los 9 repositorios, derivada de los baselines verificados mediante worktrees (sin tocar `main` ni ramas funcionales históricas).
- **Contexto:** CLINE-02 FASE 6. Convención propuesta por el mandato.
- **Consecuencias:** Cambios de solo contexto/AGENTS, sin funcionalidad comercial; sin merge a `main`.
- **Autorización:** mandato CLINE-02.

## D-2026-12-30-08 — Resultados acreditados B1 conservados, staging y producción

- **Fecha:** 2026-12-30
- **Decisión:** Se conservan los resultados acreditados de B1-CLOSURE-03: integración aislada PASS, cierre técnico 38/41 criterios, diez ejecuciones universales positivas, setenta evidencias persistentes recuperadas, **staging NOT READY** y **producción NO-GO**. No se reinician fases anteriores ni se despliega.
- **Consecuencias:** Los bloqueos vigentes (CI federado universal, acceso privado a Governance, custodia institucional, seguridad de imágenes, infraestructura oficial, certificación de staging) permanecen registrados y pendientes.
- **Autorización:** mandato CLINE-02, FASE 5.
