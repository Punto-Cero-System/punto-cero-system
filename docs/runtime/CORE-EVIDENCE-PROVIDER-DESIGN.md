# Runtime Evidence Provider: diseno pendiente

El contrato existente `CoreEvidenceProvider` solo recibe `requestId` y entrega
evidencia opcional y opaca por dominio o `unavailable`. `RuntimeEvidenceAdapter`
la proyecta sin autenticarla; `UnavailableCoreEvidenceProvider` devuelve
`unavailable`. Core Client expone ejecucion, no un provider de evidencia.

## Referencias preparadas, no conectadas

`CoreClientEvidenceProvider.getEvidenceReference` acepta la propuesta interna
`ExecutionReference` con `requestId`, `executionId`, `consumerId`, `operation`
y `timestamp`. Rechaza referencias incompletas, fechas invalidas y campos
adicionales. La propuesta `EvidenceReference` enlaza una referencia opaca con
la ejecucion; no constituye prueba de origen, autorizacion ni verificacion.

El endpoint propuesto es `POST /api/v1/evidence`, pero no se encontro su
contrato ni implementacion en este repositorio. El metodo no realiza peticiones
y devuelve `unavailable`; un resultado positivo solo es un tipo previsto, no
una funcionalidad implementada. La composicion sigue usando
`UnavailableCoreEvidenceProvider`. El puerto actual del Runtime solo pasa
`requestId` antes de Admission: aun faltan la procedencia y el ciclo de vida
aprobados de `executionId`, las demas referencias y el vinculo con Core.
No se deben tomar esos valores del payload como evidencia.

## Persistencia

El artefacto local `packages/infrastructure/postgres/dist` contiene codigo
compilado de un pool y repositorios ajenos al flujo Runtime; no forma parte del
workspace y no se encontro un esquema para ejecuciones, transiciones ni
referencias de evidencia. No se conecto a una instancia ni se crearon tablas.
El contrato interno propuesto se describe en
[RUNTIME-PERSISTENCE-SCHEMA.md](./RUNTIME-PERSISTENCE-SCHEMA.md). El usuario
autorizo disenar tablas exclusivas de Runtime y agregar un driver y migraciones
aditivas cuando sean necesarios. Aprobo el modelo inicial de cuatro tablas;
siguen pendientes el entorno aislado, la configuracion y la revision previa
de migraciones.
No reutilizar tablas de identidad, licencia o workspace.

Para una integracion futura, definir mediante ADR un contrato interno de
`RuntimeEvidenceProvider` que correlacione, como minimo:

| Dato | Requisito pendiente |
|---|---|
| `requestId` | Vinculacion a la solicitud interna. |
| `consumerId` | Identidad resuelta, no la afirmacion del consumidor. |
| `workspaceId` | Referencia y resolucion correspondientes. |
| `capabilities` | Referencias y resoluciones autorizadas para la operacion. |
| `timestamp` | Emision y politica de expiracion acordada. |
| `issuer` | Fuente autorizada y confianza configurada. |
| `signature` o referencia verificable | Mecanismo y validacion acordados, no valores autoafirmados. |

Estos campos se expresan en el puerto interno futuro
`ContextualCoreEvidenceProvider`; no esta conectado ni reemplaza el contrato
existente. Su firma es solo un campo de datos, no implementa firma ni verifica
autenticidad. No se modifica el contrato publico. Un provider no configurado
mantiene produccion bloqueada. El
verificador inyectado actual comprueba estructura y referencia de su resultado;
`verified: true`, un timestamp y un issuer no sustituyen una fuente de
confianza. Solo un provider real autorizado y su verificacion podran producir
una conclusion verificable. Definir tambien caducidad, replay, revocacion,
aislamiento y vinculacion entre solicitud, evidencia, Authorities y envelope.
