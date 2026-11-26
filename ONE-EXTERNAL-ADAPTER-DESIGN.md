# ONE-EXTERNAL-ADAPTER-DESIGN — Punto Cero System

> Diseño de `OneExternalAdapter` (BLOQUE 72).

## Responsabilidad

Frontera neutral entre System y One:
- connect/disconnect
- health/version
- handshake

Depende de contratos neutrales y OneSystemConnector.  
No depende de backend interno One, modelos de negocio ni DB.  
No maneja negocio One. No duplica identidad. No accede Core.