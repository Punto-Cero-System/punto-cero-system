# ONE-REAL-IDENTITY-SANDBOX-AUDIT — Punto Cero System

> Auditoría READ ONLY de identidad externa One (BLOQUE 76).

## Identidad actual de One

- Autenticación JWT local.
- Usuarios en MongoDB.
- Roles/permisos locales.
- Perfiles y system_identity local.

## Autoridad actual

- One controla identidad localmente.

## Compatibilidad con System Identity

- Mapeo futuro: external_id + source → entity_id.
- Proyección sin migración real.

## Riesgos

- Identidad duplicada.
- Sesiones activas.
- Compatibilidad de tokens.

## Estrategia futura

- Identity discovery.
- Identity mapping.
- Federated access.
- Dual validation.
- Retiro de identidad duplicada.

No se modificó repo externo. No se modificó código.