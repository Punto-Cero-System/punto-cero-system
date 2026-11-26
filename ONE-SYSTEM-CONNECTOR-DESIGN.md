# ONE-SYSTEM-CONNECTOR-DESIGN — Punto Cero System

> Diseño de la capa futura `OneSystemConnector` (BLOQUE 22). Sin implementación.

## Responsabilidades

- Adaptar comunicación One → System.
- Transformar contratos (OneExternalConsumerContract ↔ RuntimeRequest/Response).
- Validar versión de contrato.
- Manejar compatibilidad (UNKNOWN/REGISTERED/COMPATIBLE/READY/DENIED).

## No debe

- Manejar negocio de One.
- Duplicar identidad.
- Acceder Core L1.
- Implementar login o migración.

## Handshake

```
OneSystemConnector.handshake(contractVersion, capabilities)
  -> { consumer_id, contract_version, capabilities, status }
```

## Request / Response

- Request: `OneExternalConsumerContract` (neutral, versionado).
- Response: `RuntimeResponse` (System).

## Compatibility status

UNKNOWN, REGISTERED, COMPATIBLE, READY, DENIED.

## Validaciones

- Solo documentos.
- Cero cambios externos.
- Cero commits.

Próximo bloque: BLOQUE 23 — One External Consumer Runtime Connection (solo tras aprobación explícita).  
No continuar automáticamente.