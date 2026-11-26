# ONE-EXTERNAL-REPOSITORY-CONNECTION-AUDIT — Punto Cero System

> Auditoría READ ONLY del repositorio externo One (BLOQUE 51).

## Backend

- Framework: FastAPI (Python 3.11+).
- APIs: múltiples routers bajo `/api/*` (auth, community, content, workspace, etc.).
- Autenticación: JWT (python-jose), bcrypt, brute-force lockout.
- Usuarios: modelo `User` (Mongo), perfiles, roles.
- Permisos: `policy_can`, `access_bridge`.
- Modelos: `models.py`, `models_profile.py`, `models_business.py`, etc.
- Puntos de integración: `access_bridge_routes.py`, `workspace_routes.py`, `system_identity.py`.

## Frontend

- Framework: React 19 (CRA/craco).
- Consumo API: axios.
- Identidad/sesión: `frontend/src/system/*` (sessionManager, systemIdentities, accessContext).
- Almacenamiento: token JWT en frontend (localStorage/sessionStorage según implementación).

## Infraestructura

- Configuración: `.env` (Mongo, JWT secret, etc.).
- Dependencias: `requirements.txt` (backend), yarn (frontend).
- Despliegue: web en `www.puntocerosystem.com` (según README).

## Conclusión

One es una aplicación sustancial con autenticación y autorización locales. No consume System contracts. Requiere preparación contractual antes de conexión real. No se modificó el repo externo.