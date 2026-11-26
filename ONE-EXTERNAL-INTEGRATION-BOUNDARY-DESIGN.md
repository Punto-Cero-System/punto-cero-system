# ONE-EXTERNAL-INTEGRATION-BOUNDARY-DESIGN — Punto Cero System

> Diseño de frontera de integración externa (BLOQUE 52).

## Flujo

```
System
  |
  | Consumer Contract
  |
Universal Adapter
  |
  | External Consumer Boundary
  |
One Application
```

## Información que puede entrar a One

- Identidad verificada (identity_reference).
- Contexto universal (UniversalContext).
- Workspace.
- Capacidades autorizadas.
- Licencia.

## Información que NO debe salir del Core

- Datos internos del Core.
- Reglas de autorización global.
- Contratos privados.
- Implementaciones internas.

## Decisión

La frontera se implementa mediante `OneExternalConsumerContract` + `OneSystemConnector`, sin exponer internals. No se implementó conexión.