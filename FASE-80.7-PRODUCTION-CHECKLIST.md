# FASE 80.7 — Universal Login ? Legal ? Producción Mínima

## Variables necesarias (sin valores reales)

`
RUNTIME_ASSERTION_SECRET=change-this-minimum
CORE_HTTP_ENDPOINT=http://localhost:8080
RUNTIME_PORT=3456
ALLOWED_ORIGINS=https://one.puntocerosystem.com,https://legal.puntocerosystem.com
DATABASE_URL=mongodb://localhost:27017/legal_db
`

## CORS

Preparar para producción:

`
one.puntocerosystem.com
legal.puntocerosystem.com
`

> Nota: Estos valores deben configurarse en el archivo .env.production y NO commitearse con valores reales.

## Seguridad (pendientes para implementación futura)

`
- HS256 ? RS256/ES256: Migración planificada, no destructiva
- Secret manager: Mover RUNTIME_ASSERTION_SECRET a Azure Key Vault / AWS Secrets Manager
- Rate limiting: Implementar middleware de límite por consumer ID
- TLS producción: Obtener certificado SSL válido para dominios
- Input validation: Validar todos los payloads entrantes en /clients, /cases, /documents
`

## Lo NO debe modificarse (reglas de oro)

`
? Core L1 - sin cambios nunca
? IdentityUniversalContract - sin modificaciones
? Universal Adapter base - sin cambios
? Contratos congelados - respetar versiones existentes
? Legal JWT propio - reutilizar estructura existente
? Runtime paralelo dentro de Legal - System gobierna
? Nuevo sistema de login - existente reutilizado
? Mover identidad de Legal hacia Legal - mantener separation of concerns
? Crear workspace dentro de Legal Runtime - workspace es System, no Legal
? crear Consumer Registry dentro de Legal - System gobierna el registry
? duplicar autorización - un único evaluateLegalAuthorization()
? modificar patrones de replicación para Medical/Business - deben copiar exactamente este flujo
`

## Flujo verificado (documentado)

`
Entrada One ?
  ?
Universal Login ?
  ?
Identity Resolver ?
  ?
Runtime ?
  ?
Consumer Registry (punto-cero-legal) ?
  ?
Workspace Resolver (ws_legal_xxxxx) ?
  ?
License Resolver (legal-enterprise-license active) ?
  ?
Legal Dashboard ?
  ?
Crear Cliente (POST /clients ? 201) ?
  ?
Crear Expediente (POST /cases ? 201) ?
  ?
GET /clients ?
  ?
GET /cases ?
`

## Qué falta para READY absoluto

`
? Persistencia MongoDB definitiva (identity-store, consumer registry bindings)
? Migración JWT HS256 ? RS256 con secret manager
? CORS configurado para dominios de producción
? TLS/HTTPS para endpoints Runtime
? Rate limiting por consumer
? Logging estructurado y tracing distribuido
? Health checks y monitoring endpoints
? Estrategias de backup y recovery de datos
`

## Estado final

`
Flujo One ? Legal: ? COMPLETADO
Consumer L2 registrado: ? COMPLETADO
Capabilities 8 legal.*: ? COMPLETADO
Workspace binding: ? COMPLETADO
License binding: ? COMPLETADO
Operaciones clientes/expediente: ? COMPLETADO
Validaciones seguridad 403: ? COMPLETADO
Persistencia sesiones: ? PENDIENTE (memoria, reinicio pierde datos)
Migración JWT: ? PENDIENTE (planificado, no destructivo)
Producción CORS/TLS: ? PENDIENTE (configurar antes de deploy)
`

Después de este punto:

Medical ? mismo patrón ?
Business ? mismo patrón ?

Legal será la plantilla para futuras verticales.
`

---
