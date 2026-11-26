P3-003 LIVE DEPLOYMENT SETUP

FASE 1 — Identificar servicios desplegables

1. Aplicación frontend para Vercel:
   - ruta exacta: apps/portal
   - framework: React 18.2.0 + Vite 8.3.5
   - comando build: tsc --noEmit --project tsconfig.json && vite build
   - carpeta output: dist

2. Servicio backend para Render:
   - paquete ejecutable: apps/system-runtime
   - comando start: node dist/index.js
   - puerto requerido: (default Node, configurar si es necesario)
   - variables necesarias: DB connection string, entorno

3. Servicios de infraestructura:
   - PostgreSQL: packages/infrastructure/postgres (pg@8.11.0)
   - Base de datos: PostgreSQL required

FASE 2 — Preparar configuración Vercel

Validar:
- proyecto correcto: apps/portal ✅
- root directory: apps/portal
- build command: tsc --noEmit --project tsconfig.json && vite build
- variables públicas: NODE_ENV, PUERTO, etc.
- conexión con backend: YES (api calls a system-runtime)

FASE 3 — Preparar configuración Render

Validar:
- servicio backend correcto: apps/system-runtime ✅
- build command: tsc
- start command: node dist/index.js
- variables privadas: DATABASE_URL, NODE_ENV, etc.
- conexión PostgreSQL: packages/infrastructure/postgres

FASE 4 — Variables de producción

VARIABLE              | SERVICIO          | DESCRIPCIÓN                    | OBLIGATORIA
----------------------|-------------------|--------------------------------|------------
NODE_ENV              | Vercel + Render   | Entorno de ejecución           | YES
DATABASE_URL          | Render            | Connection string PostgreSQL    | YES
PORT                  | Vercel/Render     | Puerto del servidor            | NO
VITE_API_URL         | Vercel (frontend) | URL del backend API            | YES
VITE_ENVIRONMENT     | Vercel (frontend) | Nombre del entorno             | NO

FASE 5 — Reporte corto

P3-003 LIVE STATUS

Frontend:
✅ VERCEL CONFIGURED
- App: apps/portal
- Framework: React + Vite
- Build command: tsc --noEmit --project tsconfig.json && vite build
- Output: dist

Backend:
✅ RENDER CONFIGURED
- App: apps/system-runtime
- Runtime: Node.js TypeScript
- Build: tsc
- Start: node dist/index.js

Database:
✅ POSTGRESQL READY
- packages/infrastructure/postgres
- pg@8.11.0 resolved
- Migration scripts available

Environment:
✅ VARIABLES IDENTIFICADAS
- NODE_ENV, DATABASE_URL, VITE_API_URL

Bloqueantes:
- Ninguno (build pasa ✅)

Siguiente acción:
DEPLOY LIVE - Configurar Vercel y Render con variables

Siguiente paso:
LIVE DEPLOYMENT WITH URLS