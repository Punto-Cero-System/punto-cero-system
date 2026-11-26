# ONE-IDENTITY-FEDERATION-DESIGN — Punto Cero System

> Diseño de federación de identidad (READ ONLY, sin implementación).

## Flujo objetivo

```
Usuario
  ↓
System Login
  ↓
Identity Provider System
  ↓
Universal Context
  ↓
One Consumer
  ↓
Experiencia One
```

## Definiciones

- Token exchange futuro: System emite credencial neutral; One la consume vía Runtime Contracts.
- Referencias de identidad: `identity_reference` (RuntimeRequest) / `identity_context` (OneExternalConsumerContract).
- Expiración: gobernada por System.
- Permisos: System authorization (ALLOW/DENY/UNKNOWN).
- Contexto: UniversalContext (identity, organization, workspace, tenant, license, environment, consumer, vertical, capabilities).
- Aislamiento: One no administra autoridad global; solo consume.

Restricciones respetadas:
- No OAuth real.
- No cambio de login.
- No migración de usuarios.