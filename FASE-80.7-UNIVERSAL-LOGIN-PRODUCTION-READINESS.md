# FASE 80.7 — Universal Login ? Legal ? Producción Mínima

## CONTEXTO OBLIGATORIO

Estamos construyendo Punto Cero System como sistema operativo global.

Arquitectura oficial:

`
Punto Cero One (puerta principal)
        |
        ?
Universal Login
        |
        ?
System Runtime
        |
        ?
Identity / Authorization / Workspace / License
        |
        ?
Consumer L2
        |
        ?
Legal / Medical / Business
        |
        ?
Workspace operativo
`

NO crear sistemas paralelos.
NO crear nuevos login.
NO modificar Core L1.
NO modificar contratos congelados.
NO crear Runtime dentro de las verticales.

El objetivo NO es desarrollar Legal nuevamente.

El objetivo es:

> Conectar las verticales existentes al Login Universal y dejarlas operativas para pruebas reales.

---

## REPOSITORIOS INVOLUCRADOS

### System (gobierno)

Ruta:

`
C:\Users\darwi\punto-cero-system
`

Responsabilidad:

- Universal Login
- Runtime
- Consumer Registry
- Workspace Binding
- License Binding
- Identity Resolution

System gobierna.

---

## Legal (primera vertical)

Ruta:

`
C:\Users\darwi\Documents\punto-cero-legal
`

Responsabilidad:

- Operación jurídica
- Clientes
- Expedientes
- Documentos
- Facturación
- Workflows legales

Legal es consumidor L2.

Legal NO gobierna identidad.

---

## One

Responsabilidad:

Entrada principal del usuario.

Flujo:

`
One
 |
 Login Universal
 |
 Runtime
 |
 Consumer seleccionado
 |
 Workspace
`

---

# ESTADO ACTUAL CONFIRMADO

FASE 80.6 validó:

? Usuario demo entra desde One

`
One
 ?
Login Universal
 ?
Runtime
 ?
punto-cero-legal
 ?
Workspace Legal
 ?
Legal Dashboard
`

? Consumer:

`
punto-cero-legal
`

registrado.

? Capabilities:

`
legal.execute
legal.clients.read
legal.clients.write
legal.documents.write
`

funcionando.

? Workspace:

`
ws_legal_xxxxx
`

resuelto.

? License:

`
legal-enterprise-license
`

activa.

? Operaciones reales:

`
POST /clients
POST /cases
GET /clients
GET /cases
`

funcionando.

---

# OBJETIVO DE ESTA FASE

NO agregar funcionalidades.

NO rehacer arquitectura.

Solo cerrar los puntos necesarios para pruebas reales.

---

# FASE 80.7-A — Auditoría Final de Producción

Auditar únicamente:

`
C:\Users\darwi\punto-cero-system
`

y validar:

## 1. Identity Store

Actualmente:

`
identity-store.ts
`

usa memoria.

Confirmar:

- usuarios
- sesiones
- TTL
- pérdida después de reinicio

No implementar todavía.

Solo documentar.

---

## 2. Consumer Registry

Confirmar:

Estado actual:

`
DefaultConsumerRegistry
Map()
`

Validar:

- One registrado
- Legal registrado
- persistencia pendiente

---

## 3. Workspace Binding

Confirmar:

Legal actualmente:

`
consumerId:
punto-cero-legal

workspace:
ws_legal_xxxxx
`

Documentar si vive en memoria.

---

## 4. License Binding

Confirmar:

`
legal-enterprise-license
`

estado activo.

---

# FASE 80.7-B — Preparación Producción

Crear solamente documentación:

Archivo:

`
C:\Users\darwi\punto-cero-system\FASE-80.7-PRODUCTION-CHECKLIST.md
`

Debe contener:

## Variables necesarias

`
RUNTIME_ASSERTION_SECRET
CORE_HTTP_ENDPOINT
RUNTIME_PORT
ALLOWED_ORIGINS
DATABASE_URL
`

Sin valores reales.

---

## CORS

Preparar:

`
one.puntocerosystem.com
legal.puntocerosystem.com
`

---

## Seguridad

Documentar pendientes:

- HS256 ? RS256 futuro
- Secret manager futuro
- Rate limiting futuro
- TLS producción

---

# FASE 80.7-C — NO HACER

Prohibido:

? modificar Core L1

? crear otro login

? mover identidad de Legal hacia Legal

? crear workspace dentro de Legal Runtime

? crear Consumer Registry dentro de Legal

? duplicar autorización

? modificar Universal Adapter

---

# FASE 80.7-D — Verificación del Flujo Final

Documentar el flujo objetivo:

## Entrada One

`
Usuario
 ?
One
 ?
Universal Login
 ?
Identity Resolver
 ?
Runtime
 ?
Consumer Registry
 ?
Workspace Resolver
 ?
License Resolver
 ?
Legal
 ?
Crear Cliente
 ?
Crear Expediente
`

## Entrada Landing Legal

Debe producir exactamente el mismo flujo:

`
Landing Legal
 ?
Universal Login
 ?
Runtime
 ?
Legal Workspace
`

No debe existir:

`
Landing Legal
 ?
Login Legal propio
`

---

# ENTREGABLE FINAL

Crear:

`
FASE-80.7-UNIVERSAL-LOGIN-PRODUCTION-READINESS.md
`

Debe responder:

1. ¿Puede un usuario entrar por One?
2. ¿Puede entrar por Landing Legal?
3. ¿Runtime reconoce Legal como consumidor?
4. ¿Workspace se asigna?
5. ¿License valida?
6. ¿Puede operar clientes?
7. ¿Puede operar expedientes?
8. ¿Qué falta para producción real?

---

# RESULTADO ESPERADO

No buscamos READY absoluto todavía.

Buscamos:

`
Universal Login funcionando
        +
Legal funcionando
        +
patrón replicable
        +
lista clara de pendientes producción
`

Después de esto:

FASE siguiente:

`
Medical ? mismo patrón
Business ? mismo patrón
`

Legal será la plantilla.

Ejecutar únicamente auditoría/documentación.
No hacer cambios destructivos.
No hacer push.
Entregar evidencia:
- git status
- git diff
- archivos creados
- pruebas ejecutadas
