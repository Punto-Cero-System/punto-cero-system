# LOCAL-ENVIRONMENT-RUN-REPORT

## URLs

| Servicio | URL |
|----------|-----|
| Portal (One) | http://localhost:3000 |
| Portal Login | http://localhost:3000/login |
| Portal Dashboard | http://localhost:3000/dashboard |
| Runtime API | http://localhost:10000 |
| Runtime Health | http://localhost:10000/health |

## Credenciales

| Vertical | Email | Password | Consumer | Workspace |
|----------|-------|----------|----------|-----------|
| Legal | abogado.demo@puntocerosystem.com | LegalDemo123! | punto-cero-legal | ws-legal-usr-020 |
| Medical | doctor.demo@puntocerosystem.com | MedicalDemo123! | punto-cero-medical | ws-medical-usr-030 |
| Business | empresa.demo@puntocerosystem.com | BusinessDemo123! | punto-cero-business | ws-business-usr-040 |

## Servicios levantados

| Servicio | Puerto | Estado |
|----------|--------|--------|
| Portal (Vite dev) | 3000 | OK |
| System Runtime | 10000 | OK |

## Cómo levantar

### 1. Runtime

```powershell
cd C:\Users\darwi\punto-cero-system
pnpm run --filter punto-cero-system-runtime build
$env:RUNTIME_ASSERTION_SECRET = "local-demo-secret"
$env:PORT = "10000"
node apps/system-runtime/dist/index.js
```

### 2. Portal

```powershell
cd C:\Users\darwi\punto-cero-system\apps\portal
npx vite --port 3000
```

### 3. Usar

1. Abrir http://localhost:3000/login
2. Ingresar credenciales de cualquier vertical
3. Ver el dashboard con identidad, workspace y capabilities

## Flujo validado

```
Login Universal (Portal :3000/login)
        ↓
Identity (Runtime :10000/identity/login)
        ↓
Session Token
        ↓
Workspace Resolve (Runtime :10000/workspace/resolve)
        ↓
Consumer + Capabilities + License
        ↓
Dashboard (:3000/dashboard)
```

## Problemas encontrados

### Preexistentes (no corregidos)
- Portal no tenía login funcional — solo placeholder "acceso no habilitado"
- Portal no tenía vite.config.ts — se creó uno mínimo
- runtime-composition.ts tiene un error de sintaxis (línea 50: `ws_legal_,`) — no se tocó
- El portal no persiste sesión entre recargas de página (se usa localStorage)

### Configuración necesaria
- `RUNTIME_ASSERTION_SECRET` env var requerida por el Runtime
- Puerto 10000 debe estar libre para el Runtime
- Puerto 3000 debe estar libre para el Portal

### Limitaciones conocidas
- Los usuarios son in-memory (no hay persistencia)
- No hay operaciones reales en las verticales (solo identidad + workspace)
- No hay integración con Legal backend (eso es FASE 79)

## VEREDICTO

**READY** — Un usuario puede abrir el navegador en http://localhost:3000/login, iniciar sesión con cualquiera de las tres credenciales y ver su workspace con identidad, consumer, capabilities y licencia.
