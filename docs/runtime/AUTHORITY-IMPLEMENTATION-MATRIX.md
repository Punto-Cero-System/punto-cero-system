# Authority Implementation Matrix

Las interfaces y adaptadores existen; no existe un provider autenticado
conectado. Las implementaciones compuestas cierran con `authority-unavailable`.
Los repositorios en memoria son consultas de datos, no autorizacion.

| Authority | Puerto | Adapter/servicio | Provider real | Estado |
|---|---|---|---|---|
| Consumer Trust | Existente | Existente; consulta servicio | Pendiente | Unavailable |
| Session | Existente | Existente | Pendiente | Unavailable |
| Identity | Existente | Existente | Pendiente | Unavailable |
| License | Existente | Existente | Pendiente | Unavailable |
| Capability | Existente | Existente | Pendiente | Unavailable |
| Workspace | Existente | Existente | Pendiente | Unavailable |

[`createAuthorities`](../../packages/runtime-infrastructure/src/composition/createAuthorities.ts)
compone las implementaciones existentes. `UnavailableAuthorityProvider`
expone `available: false` y `provider_not_configured` internamente y adapta
ese estado al resultado existente `authority-unavailable` de los servicios.
No aporta un backend ni autenticidad. Consumer Trust tambien requiere un
validador de trust autorizado.

Antes de habilitar una Authority se necesita fuente verificable, vinculacion
de identidad y referencias, semantica de fallos y pruebas contra el backend
aprobado. Un doble con `verified: true` no cumple estos requisitos.
