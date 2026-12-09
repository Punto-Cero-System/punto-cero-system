# Privileged Boundary: limite real

**No se puede garantizar aislamiento frente a codigo privilegiado dentro del
mismo proceso con las APIs actuales.** La composicion puede construir e inyectar
dependencias; ese mismo codigo puede sustituir el orquestador, Admission,
verificador o consumidor de senal.

La ruta oficial Entry -> Admission -> Application -> Orchestrator ->
CoreExecutionAdapter usa senales en memoria de uso unico. Con el consumidor de
senal oficial el adapter rechaza una llamada directa sin Admission. Esto no
protege una instancia con otro consumidor de senal ni el Core Client directo.
Tampoco prueba la procedencia del `ContextEnvelope`.

Rutas concretas:

* `createRuntimeConsumerEntry` admite un `authorityOrchestrator` inyectado.
  La ruta oficial requiere el recibo interno del orquestador existente;
  esto no impide que codigo privilegiado manipule objetos del mismo proceso.
* `CoreExecutionAdapter` admite un consumidor de Admission inyectado.
* `runtime-composition` devuelve `coreClient` en `RuntimeComposition`, y
  `CoreClientImpl.executeCore` es publico.
* Runtime Bridge, Application e Infrastructure tienen exports accesibles al
  codigo que puede importar esos paquetes.

Por tanto no esta garantizado que codigo privilegiado no salte Admission,
construya un contexto manual o invoque Core directamente. No se retiraron APIs.
La mitigacion requiere ADR y limites de proceso/credenciales, exports de
paquetes, reglas de dependencias y acceso restringido a Core; pruebas estaticas
de imports son una barrera adicional, no aislamiento. No conectar Core real
hasta acordar e implementar esas medidas.

Portal y SDK se auditaron separadamente: ver
[Portal](./PORTAL-INTEGRATION-AUDIT.md) y
[SDK](./SDK-CONSUMER-CONTRACT-AUDIT.md). La integracion de verticales externos
queda pendiente y no se inspecciono en esta fase.
