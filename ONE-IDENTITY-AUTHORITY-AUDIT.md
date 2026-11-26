# ONE-IDENTITY-AUTHORITY-AUDIT — Punto Cero System

> Auditoría READ ONLY de identidad en Punto Cero One (BLOQUE 28-31, FASE 1).

## 1. ¿Quién controla hoy la identidad?

- Backend One controla usuarios, autenticación JWT, permisos y roles localmente.
- `auth.py`, `auth_routes.py`, `community_auth.py`, `identity_core.py`, `identity_registry.py`, `system_identity.py`.
- Frontend almacena sesión/token y gestiona identidad local.

## 2. Duplicación

- Identidad canónica local (`system_identity.py`) coexiste con usuarios Mongo.
- Perfiles y roles locales duplican autoridad que debería ser de System.
- Access bridge y policy_can implementan autorización local.

## 3. Qué pertenece a System

- Identidad global (`entity_id`), autenticación universal, autorización global, contexto, capacidades, licencias, runtime, audit.

## 4. Qué permanece en One

- Perfil de producto, UX, comunidad, contenido, interacción, operaciones propias.
- Datos de producto (Mongo).

## 5. Conclusión

One mantiene autoridad local sobre identidad; debe transicionar a consumidor gobernado por System Identity sin migración real en esta fase. No se modificó código.