# ONE-INTEGRATION-CONSOLIDATION-AUDIT — Punto Cero System

> Auditoría READ ONLY de la superficie One (BLOQUE 86-90).

## Estado actual

Componentes en `packages/universal-adapter/src/consumers/one/`:
- OneConsumerAdapter
- OneSystemConnector
- OneIntegrationGateway
- OneExternalAdapter
- OneIdentitySandboxAdapter
- OneContextSandboxAdapter
- Contratos: IdentityFederation, ConsumerIdentityAccess, ConsumerAccessFlow, OneHandshake, OneFederatedIdentity, OneFederatedContext, OneCapabilityFederation, OneExternalConnection.

## Duplicaciones

- Handshake/compatibility en gateway y connector.
- Capacidades en JSON y Set interno.
- Estados dispersos en múltiples validaciones.

## Responsabilidades

- OneSystemConnector: única puerta externa (conexión, identidad, contexto, capacidades, flujo).
- OneConsumerAdapter: validación y ejecución interna.
- Gateway/ExternalAdapter: compatibilidad y conexión sandbox.

## Autoridad

- Identidad: System.
- Contexto: System Context Engine.
- Capacidades: System Runtime.
- Datos de negocio: One.

## Fronteras

System → Universal Adapter → OneSystemConnector → One (futuro).

## Riesgos

- Contratos múltiples sin unificación.
- Persistencia en memoria.
- Sin conexión real aún.

No se modificó código. No se modificó repo externo.