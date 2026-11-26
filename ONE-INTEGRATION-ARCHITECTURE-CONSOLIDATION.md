# ONE-INTEGRATION-ARCHITECTURE-CONSOLIDATION — Punto Cero System

> Auditoría READ ONLY y consolidación arquitectónica de la integración One (BLOQUE 24).

## 1. Arquitectura actual

```
One (conceptual)
  ├── OneConsumerAdapter
  │     ├── Consumer Registry
  │     ├── Identity Context
  │     ├── Universal Context
  │     ├── Capability Catalog
  │     ├── Runtime Bridge Client
  │     └── Runtime Contracts
  ├── OneIntegrationProfile
  ├── OneExternalConsumerContract
  ├── OneIntegrationGateway
  └── OneSystemConnector
```

Componentes y responsabilidades:

| Componente | Responsabilidad actual |
|---|---|
| `OneConsumerAdapter` | Recepción/validación/propagación de contexto, identidad, capacidades, ejecución runtime. |
| `OneIntegrationProfile` | Modelo unificado de integración y estado consolidado. |
| `OneExternalConsumerContract` | Frontera neutral/versionada para consumo externo. |
| `OneIntegrationGateway` | Handshake, compatibilidad, negociación de capacidades. |
| `OneSystemConnector` | Transformación contrato ↔ RuntimeRequest/Response. |
| `one-consumer-manifest.json` | Definición oficial del consumidor (registrado). |
| `one-capability-catalog.json` | Catálogo de capacidades One. |

## 2. Duplicaciones

- Estados dispersos: context/identity/capability/registro/bridge vs `ConsumerIntegrationStatus`.
- Capacidades duplicadas entre catálogo JSON y Set interno del adapter.
- Handshake/compatibility en gateway y connector (solapamiento).
- Contexto propagado vía payload (contrato congelado).

## 3. Dependencias

```
OneConsumerAdapter
  -> Consumer Registry
  -> Universal Context
  -> Identity Context
  -> Capability Catalog
  -> Runtime Bridge Client
  -> Runtime Contracts

OneSystemConnector
  -> OneExternalConsumerContract
  -> Runtime Contracts

OneIntegrationGateway
  -> contratos/versiones/capacidades
```

## 4. Fronteras arquitectónicas

- Core L1: no tocado.
- System Runtime: no modificado.
- Runtime Bridge: no modificado.
- Legal/Medical/Business: no conectados.
- One externo: no modificado.

## 5. Autoridad

- Identidad: System (IdentityUniversal).
- Contexto: System (UniversalContext).
- Capacidades: System goberna plataforma; One goberna capacidades de producto.
- Autorización: System Runtime.

## 6. Única puerta de integración

Recomendación: `OneSystemConnector` debe ser la única puerta de integración futura para el repo externo One, usando `OneExternalConsumerContract` y Runtime Contracts.

Componentes internos:
- `OneConsumerAdapter`
- `OneIntegrationProfile`
- `OneIntegrationGateway`
- catálogos/manifests

## 7. Riesgos de continuar sin consolidación

- Duplicación de lógica de handshake/compatibility.
- Desalineación de capacidades (JSON vs Set).
- Estados inconsistentes.
- Dificultad de conexión real con One.

## 8. Arquitectura objetivo

```
System
  ↓
OneSystemConnector (única puerta)
  ↓
OneExternalConsumerContract
  ↓
Runtime Contracts / Bridge
  ↓
System Runtime
```

## 9. Decisiones recomendadas

1. Consolidar handshake/compatibility en `OneSystemConnector`.
2. Usar `OneExternalConsumerContract` como único contrato externo.
3. Mantener `OneIntegrationProfile` como estado interno unificado.
4. Sincronizar catálogo de capacidades con adapter (fuente única).
5. No conectar repo externo hasta contrato estable.

## 10. Próximos pasos

BLOQUE 25 — One External Consumer Runtime Connection (solo tras aprobación explícita).  
No continuar automáticamente.