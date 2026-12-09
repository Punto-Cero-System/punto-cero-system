# Universal Adapter y Runtime Bridge: certificacion controlada

## Alcance y rutas

La entrada HTTP de System Runtime construye una solicitud de consumidor y
llama al Universal Adapter. Este delega `execute` a Consumer Entry; no
autentica al consumidor ni convierte sus capabilities declaradas en evidencia.
Entry aplica Evidence Provider, Authorities, Capability Binding y Admission
antes de despachar a Application, Orchestrator y Core Execution.

Runtime Bridge se usa desde Orchestrator para operaciones de consulta de
contexto, workspace, capabilities y licencia; no interviene en la operacion
`core-execution`, que Orchestrator entrega al puerto Core directamente.
Sus adaptadores delegan consultas a servicios inyectados. El Bridge no debe
considerarse una barrera de admision.

## Limites y rutas paralelas

- Universal Adapter es la ruta de la composicion HTTP auditada, **no una
  puerta unica impuesta**: la fabrica y el puerto de Consumer Entry son
  exportados. Codigo con acceso a una instancia puede invocar Entry sin pasar
  por Universal Adapter, aunque Entry conserva su propio pipeline.
- Runtime Bridge y RuntimeServiceAdapter se exportan y pueden consultar
  servicios directamente con dependencias suministradas por codigo interno;
  estas consultas no demuestran Admission ni ejecutan Core.
- Application y Orchestrator son accesibles, pero rechazan ejecuciones sin la
  senal de Admission. CoreExecutionAdapter rechaza solicitudes sin la senal
  con el verificador oficial.
- La composicion expone Core Client y permite configurarlo con un endpoint;
  codigo privilegiado puede invocarlo directamente, sustituir dependencias o
  inyectar otro verificador. No hay aislamiento del codigo del mismo proceso.
- Los metodos auxiliares de contexto del Universal Adapter delegan a los
  metodos correspondientes de Entry. En la implementacion actual, esos
  metodos no tienen el envelope completo de Authorities y fallan cerrados.
- La entrada HTTP actual reemplaza `initialContext` por `{}` antes de llamar
  al adapter; por ello no entrega referencias de licencia, workspace o
  capability al pipeline. La prueba positiva llama directamente al adapter,
  no certifica que el endpoint HTTP pueda completar ese flujo.
- No se ha certificado que consumidores externos o codigo privilegiado no
  implementen rutas propias. La inspeccion cubre este repositorio y las rutas
  mencionadas, no otros procesos o repositorios.

## Evidencia

Las pruebas controladas usan evidencia, Authorities y cliente Core simulados.
No prueban autenticacion productiva ni una conexion real a Core L1. El provider
oficial permanece unavailable. La prueba E2E preexistente de Universal Adapter
inicia un host Core real y no forma parte de esta certificacion.
