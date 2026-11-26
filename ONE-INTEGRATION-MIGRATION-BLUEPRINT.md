# ONE-INTEGRATION-MIGRATION-BLUEPRINT — Punto Cero System

> Diseño READ ONLY de migración de Punto Cero One a consumidor L2 (BLOQUE 20).
> No se modificó código ni repositorios.

## 1. Mapeo ONE ACTUAL vs SYSTEM OBJETIVO

| Área | One actual | System objetivo |
|---|---|---|
| Identity | `system_identity.py`, `identity_core.py`, `identity_registry.py` (local) | System Identity / IdentityUniversal |
| Authentication | JWT local, brute-force lockout, `/api/auth` | System auth (futuro) |
| Context | `workspace_registry`, `access_context`, `coreLegalContext` | UniversalContext / OneContext |
| Authorization | `policy_can`, `access_bridge` | System Runtime authorization |
| Capabilities | Sin catálogo neutral compartido | `one-capability-catalog.json` |
| Runtime | Sin Runtime Bridge / RuntimeRequest | Runtime Bridge + Runtime Contracts |
| Audit | Logs/eventos locales | System Audit transversal |
| Data ownership | One (Mongo) | One mantiene datos de producto; System goberna identidad/autorización/licencias |

## 2. Estrategia

- Qué queda en One: comunidad, contenido, interacción, UX, funcionalidades de producto.
- Qué pertenece a System: identidad global, autenticación universal, contexto, autorización, capabilities, licencias, runtime, audit.
- Qué se adapta: identidad local → System identity; workspace/entitlements → System context; policy_can → System authorization.
- Qué se elimina (progresivamente): identidad duplicada, autorización duplicada, reglas globales duplicadas, acoplamiento a Legal.

## 3. Plan de migración

1. Preparación: consolidar documentación y contratos públicos.
2. Conexión contractual: One consume Runtime Contracts + Adapter + Bridge (sin migración de datos).
3. Identidad: proyectar usuarios One a System identity (sin romper login actual).
4. Contexto: recibir UniversalContext en One.
5. Runtime: ejecutar capabilities One vía System Runtime.
6. Eliminación de duplicidades: retirar autoridad local progresivamente.

## 4. Riesgos

- Técnicos: desalineación de versiones, incompatibilidad de contratos, persistencia.
- Arquitectura: acoplamiento a Legal, identidad duplicada, contextos inconsistentes.
- Datos: migración de usuarios/perfiles/roles/entitlements.
- Seguridad: JWT locales, secretos, `.env`, sesiones activas.

## 5. Validaciones

- Solo documentos creados.
- Cero cambios de código.
- Cero commits.
- Cero modificaciones externas.

## 6. Próximo paso

BLOQUE 21 — One External Consumer Runtime Connection (solo tras aprobación explícita).  
No continuar automáticamente.