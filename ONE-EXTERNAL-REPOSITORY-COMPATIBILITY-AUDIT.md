# ONE-EXTERNAL-REPOSITORY-COMPATIBILITY-AUDIT — Punto Cero System

> Auditoría READ ONLY de compatibilidad del repositorio externo One con System (BLOQUE 19).
> No se modificó código ni repositorios.

## 1. Repositorio externo auditado

- Ruta: `C:\Users\darwi\puntoceroone\punto-cero-one`
- Stack: Python 3.11+ FastAPI + MongoDB; Frontend React 19 (CRA/craco).
- Remotos: `institucional` (Punto-Cero-System/punto-cero-one), `origin` (punto7cero7-arch/punto-cero-one).
- Rama: `conflict_160926_0918` (5 commits adelantada).

## 2. Comparación arquitectónica

| Área | One (actual) | System (contrato) | Clasificación |
|---|---|---|---|
| Identity | Identidad canónica local (`system_identity.py`, `identity_core.py`) | System Identity / IdentityUniversal | 🟡 Adaptable |
| Context | Contexto propio (workspace_registry, access_context) | UniversalContext / OneContext | 🟡 Adaptable |
| Authorization | `policy_can`, `access_bridge` locales | System Runtime authorization | 🟡 Adaptable |
| Capabilities | Sin catálogo neutral compartido | `one-capability-catalog.json` | 🔴 Requiere migración |
| Runtime | Sin Runtime Bridge / RuntimeRequest | Runtime Bridge + Runtime Contracts | 🔴 Requiere migración |
| Audit | Logs/eventos locales | System Audit transversal | 🟡 Adaptable |

## 3. Componentes

### Backend
- Framework: FastAPI
- Auth: JWT (python-jose), bcrypt, brute-force lockout
- Modelos: `models.py`, `models_profile.py`, `models_business.py`, etc.
- Servicios: identidad, workspace, acceso, policy
- APIs: múltiples routers bajo `/api/*`
- Dependencias: MongoDB (motor), emergentintegrations, etc.

### Frontend
- React 19, CRA/craco, Tailwind, Radix
- Consumo API vía axios
- Identidad/sesión en `frontend/src/system/*`
- Estado: contextos y hooks propios

## 4. Compatibilidad con contratos System

One NO consume actualmente:
- `OneExternalConsumerContract`
- `OneIntegrationProfile`
- Runtime Contracts
- Universal Consumer Adapter
- Runtime Bridge

Por tanto, la compatibilidad es parcial/documental. Requiere migración progresiva.

## 5. Clasificación general

| Componente | Estado |
|---|---|
| Identity | 🟡 Adaptable |
| Context | 🟡 Adaptable |
| Authorization | 🟡 Adaptable |
| Capabilities | 🔴 Requiere migración |
| Runtime | 🔴 Requiere migración |
| Audit | 🟡 Adaptable |

## 6. Validaciones

- `git status` del repo externo: rama `conflict_160926_0918`, 5 commits adelantada, archivo untracked `ONE-LOCAL-DISCOVERY-REPORT.md`.
- No se modificó el repo externo.
- No se crearon commits ni migraciones.
- System repo: solo documentación añadida.

## 7. Próximo paso

BLOQUE 20 — One External Consumer Runtime Connection (solo tras aprobación explícita).  
No continuar automáticamente.