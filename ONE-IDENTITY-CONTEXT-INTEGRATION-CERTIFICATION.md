# ONE-IDENTITY-CONTEXT-INTEGRATION-CERTIFICATION — Punto Cero System

> Integración foundation de identidad universal y contexto operativo para Punto Cero One (BLOQUE 14).
> Sin migración de usuarios reales, sin cambio de login, fail-closed.

## 1. Auditoría de identidad One

| Elemento | Ubicación actual | Estado futuro |
|---|---|---|
| Identity | `backend/services/identity_core.py`, `identity_registry.py`, `system_identity.py` | Migrar hacia System (🟡 temporalmente coexistente) |
| Authentication | `backend/routes/auth_routes.py`, `community_auth_routes.py`, JWT local | Migrar hacia System (🟡 coexistente) |
| Authorization | `backend/services/policy_can.py`, `access_bridge.py` | Reglas globales a System (🟡) |
| Profile | `backend/models_profile.py`, frontend | Permanece en One (🟢) |
| Roles | Roles/permisos locales | Migrar autoridad a System (🟡) |

## 2. Diseño System Identity → One

```json
{
  "identity_reference": "",
  "consumer": "punto-cero-one",
  "context": {
    "workspace": "",
    "tenant": "",
    "license": ""
  }
}
```

One consume identidad/contexto de System como proyección (`OneContext`), sin convertirse en autoridad.

## 3. Integración Context Engine

Se reutiliza `UniversalContext` (alias `OneContext`) con:
- identity
- organization
- workspace
- tenant
- license
- environment
- consumer
- vertical
- capabilities

Se añadió en `OneConsumerAdapter`:
- `evaluateIdentityContext()` → `{ decision, reason, status }`
- `identityContextStatus()` → string de decisión.

## 4. Validaciones

| Caso | Resultado esperado | Resultado obtenido |
|---|---|---|
| One con contexto válido | ALLOW | `evaluateIdentityContext` → ALLOW |
| One sin identidad | DENY | DENY (Missing identity context / User not registered) |
| One sin contexto | Fail Closed | Fail Closed |
| Usuario no registrado | DENY | DENY (User not registered) |
| Contexto incompatible | DENY | DENY (Context incompatible) |

Validación TypeScript (`tsc --noEmit`) exitosa.

## 5. Restricciones respetadas

- No se cambió login actual de One.
- No se migraron usuarios reales.
- No se eliminaron tablas ni código.
- No se modificó producción.
- No se conectó Legal/Medical/Business.
- No se tocó Core L1.

## 6. Riesgos pendientes

- Coexistencia de identidad local y System hasta migración completa.
- Mapeo de usuarios existentes pendiente.
- Validación de compatibilidad de sesiones/JWT pendiente.

## 7. Próximo bloque recomendado

BLOQUE 15 — One Runtime Capability Alignment (implementación controlada, solo tras aprobación explícita).  
No continuar automáticamente.