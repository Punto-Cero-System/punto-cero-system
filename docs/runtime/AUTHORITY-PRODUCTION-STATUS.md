# Authority Production Status

## Dictamen

Las clases y puertos existen, pero no hay una resolucion real positiva en la
composicion actual. Ninguna Authority esta READY para produccion. Las
resoluciones positivas de las pruebas utilizan dobles.

| Authority | Estado | Evidencia actual | Pendiente |
|---|---|---|---|
| Consumer Trust | UNAVAILABLE | Consulta configuracion mediante su servicio, pero siempre devuelve unavailable. | Autenticar credencial y disponer del validador de trust confiable. |
| Session | UNAVAILABLE | El servicio no autentica la referencia ni la evidencia. | Validar sesion y evidencia con fuente autorizada. |
| Identity | UNAVAILABLE | El servicio no resuelve identidad autenticada. | Vincular identidad, consumidor, sesion y evidencia validada. |
| License | UNAVAILABLE | El servicio no acredita licencia mediante evidencia. | Validar licencia y su ambito con la fuente autorizada. |
| Capability | UNAVAILABLE | El servicio no acredita capability mediante evidencia. | Resolver capability desde evidencia valida; conservar Capability Binding. |
| Workspace | UNAVAILABLE | El servicio no valida la referencia ni la evidencia. | Vincular workspace a identidad, sesion y resoluciones autorizadas. |

[`createAuthorities`](../../packages/runtime-infrastructure/src/composition/createAuthorities.ts)
compone las implementaciones existentes y repositorios de memoria. Los
puertos de Session, Identity, License, Capability y Workspace aceptan
`evidence?: unknown`, pero sus servicios actuales no consumen ni verifican
esos valores. Consumer Trust utiliza un puerto distinto de credencial.

Los puertos y adapters existentes son puntos de extension, no una prueba de
que el contrato sea suficiente para un backend de produccion. No se agregan
adapters duplicados ni se inventan datos; sin backend y semantica de evidencia
verificada se mantiene unavailable.

Ver [matriz previa](./AUTHORITY-READINESS-MATRIX.md) y
[evidencia](./CORE-EVIDENCE-READINESS.md).
