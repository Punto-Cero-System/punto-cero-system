# Procedencia y confianza del Context Envelope v1

## Alcance

Diseno conceptual y certificacion con dobles; no introduce tipos, contratos
publicos, cambios HTTP ni comportamiento productivo. Los nombres de estados
son categorias de diseno, no tipos existentes ni marcas de seguridad.

```text
Consumer / HTTP / Universal Adapter
  -> ConsumerContextInput (no confiable)
  -> transformacion y seleccion de referencias en Runtime (no confiable)
  -> EvidenceResolvedContext (provider interno confiable y verificacion pendiente)
  -> AuthorityResolvedContext (resoluciones de Authorities confiables)
  -> Capability Binding (operaciones Core)
  -> Admission
  -> AdmittedRuntimeContext
  -> Runtime Execution
```

El diagrama es una separacion logica: evidencia, referencias y resoluciones
pueden coexistir en objetos de implementacion; no implica que existan cuatro
contenedores verificados. El consumidor solicita; Authorities resuelven;
Admission decide.

## Estados del contexto

| Estado propuesto | Origen y contenido | Nivel de confianza y transicion |
|---|---|---|
| **ConsumerContextInput** | Consumidor, HTTP o Adapter: identificadores declarados, referencias de sesion, identidad, licencia, capability y workspace, metadata, correlacion y payload. | No confiable; nunca autoriza. Runtime puede validar forma, copiar, seleccionar o transformar referencias, sin elevar su confianza. HTTP actualmente descarta `initialContext`. |
| **EvidenceResolvedContext** | Evidencia recuperada por un provider interno configurado para la solicitud. | El objetivo es contener datos cuya procedencia y validez esten verificadas para la solicitud; la forma de `CoreRuntimeEvidence` no demuestra ninguna de ellas. El provider actual devuelve unavailable y los valores de prueba son simulados. Las Authorities deben usar evidencia confiable, no afirmaciones del consumidor. |
| **AuthorityResolvedContext** | Resultados de Consumer Trust, Session, Identity, License, Capability y Workspace producidos por Authorities configuradas. | Resoluciones y decisiones de las Authorities, no referencias del consumidor. Su procedencia y vinculacion con evidencia necesitan una integracion confiable. Los dobles positivos no la demuestran; las Authorities actuales no estan conectadas a evidencia real. |
| **AdmittedRuntimeContext** | Resultado de Admission tras Evidence, Authorities y, para Core, Capability Binding. | Contexto que debe ser el unico autorizado para ejecucion Runtime. La composicion controlada usa una fabrica interna tras Admission; el `ContextEnvelope` actual no prueba su origen ni garantiza que su contenido derive de las resoluciones. |

Un estado no pasa al siguiente solo por presentar campos como `trusted`,
`resolved` o `admitted`. Si falta evidencia, una resolucion o la admision,
la ruta oficial debe detenerse sin ejecutar Runtime.

## Auditoria de los contratos actuales

- [`ContextEnvelope`](../../packages/runtime-contracts/src/runtime/ContextEnvelope.ts)
  solo contiene `systemContext` y `capabilityContext?`; no tiene comprobacion
  de procedencia, integridad o vinculacion con la operacion.
- [`CoreRuntimeEvidence`](../../packages/runtime-contracts/src/runtime/CoreRuntimeEvidence.ts)
  expone cinco campos opcionales opacos. Su tipo y la respuesta `available`
  por si solos no certifican autenticidad, validez, frescura ni procedencia.
- [`AuthorityExecutionContext`](../../packages/runtime-application/src/orchestration/AuthorityExecutionContext.ts)
  conserva simultaneamente referencias y resultados opcionales. Runtime
  deriva referencias de `initialContext` o, segun la operacion, del payload;
  esta transformacion no las convierte en autoridad. El mismo tipo no impone
  el origen de los campos de resolucion.
- [`RuntimeContextAssemblyService`](../../packages/runtime-infrastructure/src/adapters/admission/RuntimeContextAssemblyService.ts)
  proyecta principal y resultados para la politica y copia el arreglo de
  capabilities, pero no verifica procedencia ni realiza una copia profunda.
  Los objetos de resolucion siguen compartiendo referencias.
- `AdmissionService` recibe una solicitud mas amplia desde Entry, pero su
  politica recibe `consumerId`, `verifiedPrincipal` y la proyeccion de
  resoluciones. Su fabrica inyectada crea el envelope sin recibir dichas
  resoluciones y sin verificar su contenido. Por tanto, el tipo y el servicio
  no garantizan la procedencia ni la derivacion del envelope.

## Invariantes de diseno y estado actual

| Invariante deseada | Garantia actual y limite |
|---|---|
| ConsumerContextInput no autoriza ni entra **como contexto admitido** directamente a Runtime. | Entry exige evidence, Authorities y Admission; Application y Orchestrator exigen una senal interna vinculada a la operacion. El payload y datos solicitados pueden seguir viajando como datos no confiables. |
| El envelope admitido no se construye desde HTTP. | En la composicion actual se usa una fabrica interna. Ni la interfaz ni AdmissionService impiden que codigo privilegiado inyecte una fabrica con contenido no confiable. |
| La evidencia no procede de afirmaciones del consumidor. | El flujo oficial consulta el provider inyectado; con provider unavailable se detiene. No existe certificacion de que cualquier provider inyectado valide procedencia o contenido. |
| Admission basa su decision solo en principal y resoluciones de Authorities, no en payload HTTP. | La politica oficial recibe la proyeccion anterior y comprueba su completitud y estados. No verifica la procedencia de esos objetos; llamadas privilegiadas pueden fabricarlos. |
| Runtime Execution requiere contexto admitido y vinculado a la operacion. | La ruta oficial transporta el envelope de Admission y exige senales internas de operacion; el chequeo actual no valida directamente la procedencia ni contenido del envelope. CoreExecutionAdapter valida su propia senal de uso unico. |
| Una referencia cambiada posteriormente no debe modificar una resolucion ya admitida. | La prueba cambia campos de la solicitud original despues de Admission en una composicion controlada. No demuestra inmutabilidad profunda, proteccion frente a mutacion de objetos compartidos ni que otra solicitud reciba la misma resolucion. |

## Limites y siguiente fase

El acceso a Entry, Bridge, Core Client y dependencias de composicion desde
codigo privilegiado del mismo proceso no esta aislado. La senal de un solo uso
no previene replay general de solicitudes o evidencia. No se certifican
criptografia, usuarios reales, Core L1, validez de resoluciones reales ni
proteccion contra mutacion concurrente.

Antes de produccion hace falta disenar, autorizar e implementar un mecanismo
de procedencia y vinculacion solicitud-evidencia-resoluciones-envelope,
control de frescura/replay y una estrategia de inmutabilidad o aislamiento.
Tambien debe decidirse como transportar el contexto HTTP como datos no
confiables. Ninguna de esas medidas se implementa en esta fase.

Ver [diseno anterior](./CONTEXT-ENVELOPE-DESIGN-V1.md) y
[pruebas de procedencia](../../packages/runtime-infrastructure/test/runtime-context-provenance-contract.test.cjs).
