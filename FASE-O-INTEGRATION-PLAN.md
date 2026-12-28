# FASE O — PLAN DE INTEGRACIÓN DEL WORKSPACE UNIVERSAL

## Estado: PLAN — Esperando validación antes de IMPLEMENTACIÓN

---

## DIAGNÓSTICO DE INTEGRACIÓN

### Flujo de datos actual (Legal Frontend)

```
LoginPage
  │ POST /api/auth/login → Legal Backend (port 8000)
  ▼
AuthContext (token + user en localStorage)
  ▼
IdentityProvider (resolveUserIdentity → verticals, profession, role)
  ▼
SystemIdentityProvider (resolveWorkspaceForIdentity → workspace, path, vertical)
  ▼
ProfessionalProvider (resolveProfessionalWorkspace → activeProfession, config)
  ▼
ProfessionalShell (/workspace/*)
  ▼
DashboardLayout (sidebar, header, navigation)
  ▼
Módulos configurados (pages, widgets)
```

### Estado de cada conexión

| # | Conexión | Estado | Problema |
|---|----------|--------|----------|
| 1 | LoginPage → AuthContext → Legal Backend | **CONECTADA** | — |
| 2 | AuthContext → IdentityProvider | **CONECTADA** | — |
| 3 | IdentityProvider → SystemIdentityProvider | **CONECTADA** | — |
| 4 | SystemIdentityProvider → ProfessionalProvider | **CONECTADA** | 3 resolvers paralelos con lógica solapada |
| 5 | ProfessionalProvider → ProfessionalShell | **CONECTADA** | — |
| 6 | ProfessionalShell → DashboardLayout | **PARCIAL** | Solo 1/12 rutas envuelve en DashboardLayout; las páginas se auto-envuelven |
| 7 | ProfessionalShell → Home | **BUG** | Hardcoded `=== 'medical'`; non-medical cae a LegalDashboard |
| 8 | ProfessionalShell → Módulos | **PARCIAL** | Solo 2/16 rutas usan `resolveProfessionalModule()`; 14 hardcoded |
| 9 | DashboardLayout → ProfessionalContext | **BUG** | `getMenuItems(basePath, user, cfg)` → 3 args a función de 2 params; labels profesionales perdidos |
| 10 | DashboardLayout → SubscriptionContext | **CONECTADA** | — |
| 11 | SubscriptionContext → FeatureGate | **CONECTADA** | — |
| 12 | FeatureGate → useEntitlement | **CONECTADA** | — |
| 13 | DarwinProvider → Auth+Professional+Case | **CONECTADA** | — |
| 14 | System Runtime ↔ Legal Frontend | **DESACOPLADA** | Frontend no consume contratos del System Runtime |

---

## PLAN DE INTEGRACIÓN

### Principio rector

NO crear arquitectura nueva. Corregir las desconexiones dentro del flujo existente.

Los componentes existen y la mayoría de las conexiones funcionan. Las correcciones son quirúrgicas:
- 1 bug de parámetros en DashboardLayout
- 1 hardcoding de profesión en ProfessionalShell
- 1 integración parcial de rutas con el registry

### Orden de implementación (según instrucción)

#### 1. Resolver de identidad
**Estado**: CONECTADO ✅
**Acción**: Ninguna modificación necesaria.
La cadena AuthContext → IdentityProvider → SystemIdentityProvider funciona. Los tres resolvers paralelos (`resolveProfessionalWorkspace`, `resolveWorkspaceForIdentity`, `defaultResolve`) convergen al mismo resultado por diseño.

#### 2. Workspace Resolver
**Estado**: CONECTADO ✅
**Acción**: Ninguna modificación necesaria.
`ProfessionalProvider` recibe `resolver={resolveProfessionalWorkspace}` en App.js:136. La resolución workspace→profesión funciona para las 17 profesiones configuradas.

#### 3. ProfessionalRegistry
**Estado**: CONECTADO pero parcialmente consumido
**Acción**: Verificar que `professionalRoutes` y `resolveProfessionalModule` están listos para ser consumidos cuando ProfessionalShell los necesite. No modificar el registry.
**Archivo**: `frontend/src/shells/professional/professionalRegistry.js`
**Riesgo**: Ninguno (solo lectura).

#### 4. ProfessionalShell — Home Universal
**Estado**: BUG — home hardcoded para medical vs legal
**Acción**: Corregir la resolución del Home para que use `resolveProfessionalHome(activeProfession)` para TODAS las profesiones, no solo medical.
**Archivo**: `C:\Users\darwi\Documents\punto-cero-legal\frontend\src\shells\professional\ProfessionalShell.jsx`
**Línea**: ~47
**Cambio**:
```jsx
// ANTES (hardcoded):
{activeProfession === 'medical' ? renderHome() : <LegalDashboard basePath="/workspace" />}

// DESPUÉS (universal):
{renderHome ? renderHome() : <LegalDashboard basePath="/workspace" />}
```
**Lógica**: `resolveProfessionalHome(activeProfession)` ya retorna el home correcto para cada profesión. Si retorna null (profesión sin home propio), cae al LegalDashboard como fallback universal (referencia implementation).
**Riesgo**: BAJO — el fallback a LegalDashboard conserva el comportamiento actual para legal y profesiones sin home propio.

#### 5. DashboardLayout — Fix parámetros de menú
**Estado**: BUG — `getMenuItems` recibe 3 args pero acepta 2 params
**Acción**: Corregir la firma de `getMenuItems` para aceptar los 3 argumentos correctos.
**Archivo**: `C:\Users\darwi\Documents\punto-cero-legal\frontend\src\components\DashboardLayout.jsx`
**Línea**: ~41 (definición) y ~137 (invocación)
**Cambio**: Agregar `user` como segundo parámetro en la definición de la función.
```jsx
// ANTES (2 params, el tercero se ignora):
const getMenuItems = (basePath, professionalConfig) => {

// DESPUÉS (3 params):
const getMenuItems = (basePath, user, professionalConfig) => {
```
**Efecto**: Las labels de navegación (`nav.people`, `nav.work`, etc.) se resolverán desde `professionalConfig.navigation` en vez de caer a defaults genéricos.
**Riesgo**: BAJO — la función ya usa `professionalConfig` internamente; solo falta que el parámetro llegue correctamente.

#### 6. Dashboard/Home Universal
**Estado**: CONECTADO ✅ (con fix del punto 4)
**Acción**: Verificar que `DashboardHome`, `ProfessionalHomeLegal`, `ProfessionalHomeMedical` siguen funcionando correctamente después del fix. No modificarlos.

#### 7. Resolución de módulos
**Estado**: PARCIAL — 2/16 rutas usan resolución dinámica
**Acción**: Documentar estado actual. NO forzar la migración de las 14 rutas hardcoded al registry en esta fase — es una optimización de FASE Q (limpieza), no de FASE O (integración). Las rutas hardcoded FUNCIONAN.
**Riesgo**: Ninguno (documentación).

#### 8. Commerce
**Estado**: CONECTADO ✅
**Acción**: Ninguna modificación necesaria.
La cadena SubscriptionProvider → FeatureGate → useEntitlement funciona. Commerce es self-contained (localStorage + planes hardcoded). Se conecta al workspace vía `SubscriptionContext.access`.

#### 9. Darwin
**Estado**: CONECTADO ✅
**Acción**: Ninguna modificación necesaria.
DarwinProvider → DarwinGravityContext consume Auth + Professional + Case correctamente. Chat API va al Legal backend.

#### 10. Validación completa del flujo
**Acción**: Levantar el Legal frontend localmente y verificar:
- Login → workspace resolve → ProfessionalShell renderiza
- DashboardLayout muestra labels correctos por profesión
- Home universal resuelve por profesión
- Commerce (FeatureGate) funciona
- Darwin carga
- Rutas de módulos responden

---

## RESUMEN DE CAMBIOS

| # | Archivo | Tipo de cambio | Líneas afectadas |
|---|---------|---------------|------------------|
| 1 | `ProfessionalShell.jsx` | Fix: Home universal (eliminar hardcoding `=== 'medical'`) | ~1 línea |
| 2 | `DashboardLayout.jsx` | Fix: Agregar `user` param en `getMenuItems` | ~1 línea |

**Total**: 2 archivos, ~2 líneas de cambio. Ambos en el repo Legal.

### Archivos que NO se modifican

- Core ✅
- Runtime ✅
- Universal Adapter ✅
- Login Universal ✅
- One ✅
- Contratos ✅
- Diseño visual / colores / estilos ✅
- Dashboards existentes ✅
- professionalRegistry ✅ (ya funciona correctamente)
- ProfessionalContext ✅
- FeatureGate / useEntitlement ✅
- DarwinProvider ✅
- AuthContext / IdentityProvider ✅

---

## RIESGOS

| Riesgo | Probabilidad | Mitigación |
|--------|-------------|------------|
| Fix de Home rompe renderizado para legal | BAJA | LegalDashboard es el fallback cuando `renderHome` retorna null |
| Fix de getMenuItems rompe menú | BAJA | El parámetro `professionalConfig` ya se usaba internamente; solo cambia quién ocupa la posición |
| Legal frontend no levanta localmente | MEDIA | Requiere `npm install`, posibles dependencias faltantes |

---

## PRÓXIMA ACCIÓN

Esperando validación de este plan antes de implementar los 2 fixes.
