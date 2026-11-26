# ONE-IDENTITY-MIGRATION-STRATEGY — Punto Cero System

> Estrategia de migración gradual de identidad (READ ONLY).

## Fases

1. Identity discovery: inventariar identidades/usuarios/roles en One.
2. Identity mapping: mapear usuario One → System identity (sin escribir).
3. Federated access: System login + consumo por One.
4. Dual validation controlada: validar identidad local y System en paralelo.
5. Retiro de identidad duplicada: eliminar autoridad local progresivamente.

## Riesgos

- Ruptura de usuarios existentes.
- Migración de datos (perfiles/roles/entitlements).
- Compatibilidad API.
- Sesiones activas (JWT locales).
- Seguridad (tokens, secretos).

## Rollback

- Mantener identidad local hasta validación completa.
- No eliminar datos hasta certificación.

## Validaciones necesarias

- TypeScript/Runtime contracts.
- Fail-closed.
- Auditoría de dependencias.

No se implementó código.