# ONE-IDENTITY-SYSTEM-ALIGNMENT — Punto Cero System

> Alineación de identidad One con System (READ ONLY).

## Modelo actual One

```
Usuario
  |
Auth One
  |
Roles One
  |
Permisos One
```

## Modelo objetivo

```
System Identity
        |
Universal Context
        |
Authorization
        |
Consumer One
```

## Alineación

- Identidad principal: System (IdentityUniversal / entity_id).
- Referencia externa: `identity_reference` en RuntimeRequest y OneExternalConsumerContract.
- Sincronización futura: proyección de usuarios One a System identity (sin migración real).
- Mapeo usuario One ↔ identidad System: `external_id` + `source` → `entity_id`.
- Reglas de autoridad: System gobierna identidad/autorización; One consume decisiones.

No se implementó código.