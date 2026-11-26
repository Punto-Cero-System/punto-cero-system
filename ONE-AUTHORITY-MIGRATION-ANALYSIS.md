# ONE-AUTHORITY-MIGRATION-ANALYSIS — Punto Cero System

> Análisis de autoridad de autenticación (READ ONLY, BLOQUE 53).

## Situación actual One

- Login local JWT.
- Usuarios en MongoDB.
- Roles/permisos locales.
- Recuperación de contraseña local.
- Sesiones locales.

## Situación objetivo System

- System Identity como autoridad.
- Federación de identidad (futuro).
- One consume identidad vía contratos.

## Opciones

A) One mantiene login local temporal (coexistencia).
B) One consume identidad federada System (futuro).
C) Migración progresiva (recomendada).

## Estrategia recomendada

Migración progresiva:
1. Discovery de identidades.
2. Mapping sin escritura.
3. Federated access controlado.
4. Dual validation.
5. Retiro de identidad duplicada.

No se implementó. No se modificó login.