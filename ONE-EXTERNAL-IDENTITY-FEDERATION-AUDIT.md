# ONE-EXTERNAL-IDENTITY-FEDERATION-AUDIT — Punto Cero System

> Auditoría READ ONLY de identidad externa One (BLOQUE 96).

## Identidad actual One

- Autenticación JWT local.
- Usuarios en MongoDB.
- Roles/permisos locales.
- Perfiles y system_identity local.

## Identidad objetivo System

- System Identity (IdentityUniversal / entity_id).
- Federación vía contratos neutrales.

## Diferencias

- One controla identidad localmente.
- System debe gobernar identidad global.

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

No se modificó repo externo. No se modificó código. No se realizaron commits.