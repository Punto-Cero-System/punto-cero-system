# Contrato de integracion: consumidor, Universal Adapter y Runtime

## Alcance

Este documento define el uso previsto de las APIs actuales; no modifica su
visibilidad ni afirma aislamiento frente a codigo privilegiado. La prueba
positiva utiliza evidencia y Authorities simuladas. El provider oficial
permanece unavailable.

```text
Consumidor -> Universal Adapter.execute -> Consumer Entry
           -> Evidence Provider -> Authorities -> Capability Binding (Core)
           -> Admission -> Dispatcher -> Application -> Orchestrator
              -> CoreExecutionAdapter -> Core Client [operacion Core]
              -> Runtime Bridge -> servicios inyectados [consultas]
```

El Runtime Boundary inicia en `Consumer Entry.execute`: valida el envelope y
ejecuta el pipeline antes de emitir la senal de admision. Universal Adapter
conecta y delega; no es una autoridad. Bridge es un componente posterior a
Admission en el flujo recomendado, no una alternativa a Entry.

## Clasificacion de exposiciones

| Exposicion | Clasificacion y uso previsto |
|---|---|
| `RuntimeUniversalAdapter.execute`, `UniversalConsumerAdapter` | Entrada oficial de consumidor con `ConsumerIntegrationRequest`. Los alias `UniversalAdapter` y `DefaultUniversalAdapter` son el mismo adapter y estan deprecados. |
| `ConsumerIntegrationRequest`, `ConsumerIntegrationResponse`, `ConsumerInitialContext`, `RuntimeApplicationOperation`, `RuntimeApplicationResult`, `RuntimeRequest`, `CapabilityResolution` | Tipos de intercambio. No conceden autoridad ni validan contenido. |
| `ConsumerAdapter`, `ConsumerMetadata`, `ConsumerStatus`, `Capability`, `CapabilitySet`; `getMetadata`, `getStatus`, `getCapabilities` | Integracion y consulta de metadata declarativa; las capabilities declaradas no prueban autorizacion. |
| `getSystemContext`, `getIdentityContext`, `getOrganizationContext`, `getWorkspaceContext`, `getLicenseContext`, `getCapabilityContext`, `getLocaleContext`, `getCountryContext` | Consultas expuestas al consumidor, actualmente fail-closed con Entry real porque carecen del envelope completo. No confiar en ellas como evidencia ni asumir que estan operativas. Las operaciones de consulta por `execute` usan el pipeline completo. |
| `AdapterRequest`, `AdapterResponse` | Modelos exportados separados; no son el envelope aceptado por `RuntimeUniversalAdapter.execute` ni prueban una decision de autorizacion. |
| `RuntimeUniversalAdapter` constructor, `initialize`, `shutdown` | Composicion y ciclo de vida confiables; sus dependencias no deben ser elegidas por payload del consumidor. |
| `RuntimeBridge`, `RuntimeServiceAdapter`, `RuntimeServiceBindings`, `ContextTransformer` | Servicios internos de composicion y consulta. Las consultas directas son posibles sin Admission: no son API autorizada de consumidor ni producen prueba de autorizacion. |
| `ConsumerRuntimeEntryAdapter`, `ConsumerRuntimeEntryPort`, `createRuntimeConsumerEntry` | Frontera interna y composicion confiable; accesibles publicamente, pero no son la puerta recomendada para consumidores. El Entry real aplica el pipeline si se invoca directamente. |
| `RuntimeApplication`, `RuntimeOrchestrator`, `createRuntimeApplication`, `RuntimeApplicationPort` | Ejecucion interna: no invocar desde consumidor. Application y Orchestrator reales requieren senal admitida. |
| `AuthorityOrchestrator`, `AuthorityOrchestratorPort`, `AuthorityExecutionContext`, `AuthorityOrchestrationRequest`, `AuthorityOrchestrationResult`, `AuthorityPipelineResolution` | Orquestacion y tipos internos, no entrada de consumidor. |
| `RuntimeApplicationDependencies`, `RuntimeApplicationAuthorities`, puertos de Authority, `RuntimeAuthorityResult`, `ProvisioningAuthorityPort`, `ConsumerTrustValidationPort` y sus tipos | Contratos de inyeccion interna; no aceptar implementaciones o resultados del consumidor como autoridad. |
| `RuntimeEvidenceAdapterPort`, `RuntimeEvidenceInputs`, `RuntimeEvidenceResult`, `RuntimeEvidenceDependencies` | Contratos internos de transporte de evidencia; la evidencia procede del provider confiable, nunca del envelope del consumidor. |
| `RuntimeContextAdmissionPort`, `RuntimeContextAdmissionRequest`, `RuntimeContextAdmissionResult`, `RuntimeContextInput`, `RuntimeInitialContext`, `RuntimeContextResolution` y tipos de outcome/target | Contratos de contexto y Admission internos. Referencias recibidas son datos no confiables, no contexto autorizado. |
| `CoreExecutionPort`, `ExecutionRequestWire`, `ExecutionResultWire`, `CoreExecutionOutcome`, `consumeAdmittedCoreExecution` | Contratos y verificador internos de ejecucion Core; el consumidor no los invoca ni inyecta. El verificador consume una senal, no genera autoridad. |
| `isConsumerIntegrationRequest`, `ConsumerTrustValidationError`, `ConsumerTrustValidationRequest`, `CoreExecutionInfrastructureError` | Validacion de forma y errores para integracion/composicion; la validacion de forma no autentica. |

## Reglas para consumidores

Usar el adapter proporcionado por la composicion y `execute` con `requestId`,
`consumerId`, `principalReference`, `credentialReference`,
`integrationMetadata`, `initialContext` y `operation`; `identityReference` y
`contextReference` son opcionales. Todos son datos o referencias enviados por
el consumidor, no evidencia ni autorizacion. El contexto inicial devuelto en
la respuesta es un eco del solicitado, no un contexto autorizado. La operacion
`authorization` esta bloqueada hasta disponer de contexto confiable.

No llamar directamente a Entry, Bridge, servicios internos, Application,
Orchestrator, CoreExecutionAdapter o Core Client, ni crear providers,
Authorities, decisiones de Admission o rutas propias para sustituir el
pipeline. Esta es una regla de integracion, no una restriccion de acceso
aplicada por el lenguaje.

## Riesgos y siguientes decisiones

- Entry, Bridge y Core Client siguen accesibles a codigo del mismo proceso;
  restringir su distribucion o acceso requiere un diseno y autorizacion
  posteriores. El constructor del adapter Core admite un verificador inyectado.
- La entrada HTTP actual reemplaza `initialContext` por `{}`. Se necesita
  definir y probar su preservacion sin convertirlo en evidencia; el flujo
  positivo de esta certificacion no atraviesa HTTP.
- Las consultas auxiliares y la prueba E2E que inicia Core real requieren
  revision posterior. No habilitar ni conectar Core real en esta fase.
- No se garantiza el comportamiento de consumidores externos ni de
  implementaciones de puertos suministradas por codigo privilegiado.

Ver tambien [certificacion de rutas y limites](./UNIVERSAL-ADAPTER-BRIDGE-CERTIFICATION.md).
