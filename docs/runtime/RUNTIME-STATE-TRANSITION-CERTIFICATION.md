# Runtime Boundary: certificacion de transiciones

> Informe historico. Para las barreras implementadas posteriormente, ver
> [estado actual](./RUNTIME-STATE-MACHINE-FINAL.md).

## Dictamen: parcial, no listo para produccion

La secuencia siguiente se demuestra con provider, Authorities y Core Client
simulados, no con evidencia ni resoluciones reales:

```text
Consumer -> Universal Adapter -> Consumer Entry
 -> Evidence Provider -> Consumer Trust -> Session -> Identity
 -> License -> Capability -> Workspace -> Capability Binding
 -> Admission -> Dispatcher -> RuntimeApplication -> RuntimeOrchestrator
 -> CoreExecutionAdapter -> Core Client simulado
```

Los nombres ConsumerContextInput, EvidenceResolvedContext,
AuthorityResolvedContext y AdmittedRuntimeContext describen estados logicos;
no son tipos cuya procedencia este garantizada por el lenguaje.

## Transiciones y evidencia

| Requisito | Resultado y alcance |
|---|---|
| ConsumerContextInput no ejecuta Runtime | En la ruta oficial, provider unavailable detiene Entry. Una operacion directa sin senal es rechazada por Application y Orchestrator. El payload sigue siendo dato no confiable y puede transportarse tras Admission. |
| Evidence solo proviene del provider | El orquestador oficial obtiene evidence del provider inyectado; metadata o payload no reemplazan evidencia ausente. El provider es una dependencia privilegiada: su origen y verificaciones no estan impuestos por el tipo. |
| Authority Resolution requerida para Admission | El orquestador oficial detiene el flujo ante Authority unavailable/rejected; la politica oficial rechaza resultados incompletos o negativos. No verifica la procedencia de objetos suministrados por codigo privilegiado. |
| Admission crea el contexto ejecutable | En la composicion controlada, la fabrica inyectada es invocada solo tras la decision positiva. No se garantiza unicidad global: otra implementacion del puerto o una fabrica privilegiada pueden devolver contenido arbitrario. |
| Runtime rechaza contexto incompleto | Admission devuelve unavailable antes de ejecutar cuando faltan resoluciones. Application y Orchestrator verifican una senal de operacion, **no** inspeccionan la integridad o procedencia del `ContextEnvelope`; no se certifica rechazo de un envelope incompleto emitido por una Admission privilegiada. |

En Core Execution, el binding compara la capability solicitada con una
resolucion habilitada. La senal de operacion y la senal consumida por
CoreExecutionAdapter son de uso unico y vinculadas a objetos en memoria; no
constituyen antirreplay general de solicitudes.

Las [pruebas de transiciones](../../packages/runtime-infrastructure/test/runtime-state-transition-certification.test.cjs)
demuestran el orden y las detenciones con dobles, asi como el fail-closed de
la fabrica real de Authorities frente a evidencia simulada. Las
[pruebas previas](../../packages/runtime-infrastructure/test/runtime-context-provenance-contract.test.cjs)
documentan la limitacion de procedencia del envelope.

## Pendiente antes de produccion

Conectar validadores reales de evidencia y Authorities existentes sin duplicar
Core, vincular solicitud/evidencia/resoluciones/envelope, definir integridad
e inmutabilidad, resolver el transporte HTTP, controlar replay y aislar las
dependencias privilegiadas. La composicion oficial permanece degradada y con
provider/validador de trust unavailable.
