# ONE-CONSUMER-MIGRATION-STRATEGY — Punto Cero System

> Diseño READ ONLY de la estrategia de migración de Punto Cero One a consumidor L2 oficial (BLOQUE 12A).
> No se modificó código ni repositorios.

## 1. Estado actual

Punto Cero One es una aplicación independiente (FastAPI + React + MongoDB) con identidad, autenticación, autorización, workspace y capacidades implementadas localmente. No consume contratos de Punto Cero System. Su integración con System es parcial/documental y mantiene acoplamiento a `punto-cero-legal`.

## 2. Arquitectura objetivo

```
Punto Cero System
  Identity / Context / Authorization / Capability / Runtime / License
        │
        ▼
  Universal Consumer Adapter
        │
        ▼
  Punto Cero One
    Community / Content / UX / Features
```

One permanece repositorio independiente y solo depende de Runtime Contracts + Adapter + Bridge.

## 3. Auditoría de identidad

| Elemento | Ubicación actual | Estado futuro |
|---|---|---|
| Identity | `backend/services/identity_core.py`, `identity_registry.py`, `system_identity.py` | Migrar hacia System |
| Authentication | `backend/routes/auth_routes.py`, `community_auth_routes.py`, JWT local | Migrar hacia System |
| Authorization | `backend/services/policy_can.py`, `access_bridge.py` | Migrar reglas globales; mantener reglas de producto en One |
| Profile | `backend/models_profile.py`, frontend perfil | Permanece en One (presentación) |
| Roles | Roles/permisos locales y entitlements | Migrar autoridad a System; One consume decisiones |

Clasificación: Identity/Auth/Authorization globales = 🟡 migrar; Profile/UX = 🟢 permanece.

## 4. Auditoría de contexto

Contexto actual de One (local) vs SystemContext:

| Campo System | Estado en One | Clasificación |
|---|---|---|
| identity | Implementado localmente | 🔴 Duplicado |
| organization | Parcial/local | 🟡 Adaptable |
| workspace | Implementado local (workspace_registry) | 🟡 Adaptable |
| tenant | No equivalente claro | 🔴 Duplicado/ausente |
| license | Entitlements locales | 🟡 Adaptable |
| consumer | No existe como consumidor System | 🔴 Ausente |
| vertical | Acoplado a Legal | 🟡 Adaptable |
| capabilities | No hay registro neutral compartido | 🔴 Ausente |

## 5. Auditoría de capacidades

Capacidades de plataforma (deben venir de System): identidad, autorización, licencia, acceso, contexto.

Capacidades de consumidor (permanecen en One): comunidad, publicaciones, interacción, contenido, feed, grupos, eventos, empleos.

| Capacidad | Responsable futuro |
|---|---|
| one.identity.read | System |
| one.authorization.evaluate | System |
| one.license.check | System |
| one.context.receive | System |
| one.community.read | One |
| one.community.publish | One |
| one.profile.manage | One |
| one.content.share | One |

## 6. Auditoría de dependencias

Permitido:
```
One → Runtime Contracts → Universal Adapter
```

No permitido:
```
One → Core L1
One → Legal
One → Medical
One → Business
```

Hallazgos: One no importa System Runtime/Core L1 actualmente, pero mantiene acoplamiento conceptual a Legal (`CORE_OPERATIVO_UNICO` → `punto-cero-legal`) y autoridad local de identidad/workspace.

## 7. Estrategia de migración

- Fase 0: Estado actual (One independiente).
- Fase 1: Consumer Registration (`consumer_id: punto-cero-one`, type: `one`, contract_version: `1.0.0`).
- Fase 2: System Identity (mover login/identidad/sesión progresivamente).
- Fase 3: System Context (recibir identity/workspace/tenant/license/capabilities).
- Fase 4: Runtime Execution (One → Adapter → Bridge → System Runtime).
- Fase 5: Eliminación de duplicados (identidad/autorización/reglas globales).

## 8. Riesgos

- Ruptura de usuarios existentes durante migración de identidad.
- Migración de datos (perfiles/roles/entitlements).
- Compatibilidad API (endpoints existentes de One).
- Sesiones activas (JWT locales).
- Despliegues independientes y versionado.
- Seguridad (tokens, secretos, .env).
- Acoplamiento a Legal y placeholders de verticales.

## 9. Orden recomendado de ejecución

1. Consolidar documentación de estado.
2. Registrar One como consumidor en System.
3. Implementar bridge client en One (solo contratos).
4. Validar contexto universal (fail-closed).
5. Ejecutar capability piloto (`one.content.read`).
6. Certificar end-to-end.
7. Migrar identidad/autorización progresivamente.
8. Eliminar duplicados.

## 10. Tabla de estado

| Componente | Estado |
|---|---|
| Punto Cero System | ✅ Certificado (foundation) |
| Punto Cero One | 🟡 Aplicación sustancial, integración parcial |
| Identity | 🟡 Migración pendiente |
| Context | 🟡 Migración pendiente |
| Capabilities | 🟡 Mapa definido, implementación pendiente |
| Runtime Integration | 🔴 No implementado |
| Migration Strategy | ✅ Diseñada (READ ONLY) |

Próximo bloque recomendado: BLOQUE 13 — One External Consumer Connection Foundation (implementación controlada, solo tras aprobación explícita).  
No continuar automáticamente.