# ONE-EXTERNAL-REPOSITORY-INTEGRATION-ADAPTER-AUDIT — Punto Cero System

> Auditoría READ ONLY del repo externo One (BLOQUE 71).

## Backend

- Framework: FastAPI (Python 3.11+).
- APIs: múltiples routers bajo `/api/*`.
- Health/version: patrón estándar disponible.
- Autenticación: JWT local, roles/permisos locales.
- Modelos: User, perfiles, workspaces, business.
- Puntos de integración: `access_bridge_routes.py`, `workspace_routes.py`, `system_identity.py`.

## Frontend

- React 19 (CRA/craco).
- Consumo API vía axios.
- Sesión/token en `frontend/src/system/*`.

## Integración

- Punto seguro: endpoints de health/version + contratos neutrales.
- Riesgos: acoplamiento a Legal, identidad duplicada, contextos locales.

No se modificó el repo externo. No se creó código.