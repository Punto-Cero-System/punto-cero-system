# Authority Implementation Status

| Authority | Interface | Provider real |
|---|---|---|
| Identity | Existente | Pendiente |
| Session | Existente | Pendiente |
| Workspace | Existente | Pendiente |
| License | Existente | Pendiente |
| Capability | Existente | Pendiente |
| Consumer Trust | Existente | Pendiente |

`UnavailableAuthorityProvider` informa `available: false` y
`provider_not_configured`. Los servicios compuestos preservan el resultado
publico existente `status: unavailable`, `reason: authority-unavailable`;
no se fabrica una resolucion positiva. No existe integracion con un provider
real. Ver [matriz tecnica](./AUTHORITY-IMPLEMENTATION-MATRIX.md).
