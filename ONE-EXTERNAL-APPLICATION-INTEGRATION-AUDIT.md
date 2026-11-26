# ONE-EXTERNAL-APPLICATION-INTEGRATION-AUDIT — Punto Cero System

> Auditoría READ ONLY del repositorio externo One (BLOQUE 25-27).

## 1. Arquitectura actual de One

- Backend: FastAPI + MongoDB, JWT, permisos locales.
- Frontend: React 19, consumo API, identidad/sesión local.
- Servicios: identidad, workspace, acceso, policy, feed, comunidad.
- Acoplamiento histórico a Legal (`CORE_OPERATIVO_UNICO`).

## 2. Comparación con arquitectura objetivo

```
System
  |
  Universal Adapter
  |
  OneSystemConnector
  |
  One Application
```

| Área | One actual | Objetivo System |
|---|---|---|
| Identity | Local (system_identity) | System Identity |
| Context | Local (workspace_registry) | UniversalContext |
| Authorization | policy_can local | System Runtime |
| Capabilities | Sin catálogo neutral | one-capability-catalog |
| Runtime | Sin bridge | Runtime Bridge |
| Audit | Logs locales | System Audit |

## 3. Qué permanece en One

- Comunidad, contenido, interacción, UX, funcionalidades de producto.
- Datos de producto (Mongo).

## 4. Qué será gobernado por System

- Identidad global, autenticación universal, contexto, autorización, capabilities, licencias, runtime, audit.

## 5. Duplicaciones y riesgos

- Identidad duplicada.
- Autorización duplicada.
- Acoplamiento a Legal.
- Frontera de workspace con placeholders.
- Documentación inconsistente.
- Estado de producción no verificado.

## 6. Conclusión

One es una aplicación sustancial con integración parcial. Requiere migración progresiva hacia System mediante contratos, sin modificar el repo externo en esta fase. No se realizaron cambios.