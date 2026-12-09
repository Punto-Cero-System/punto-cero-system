# Runtime Boundary: certificacion controlada

## Alcance

La certificacion usa evidencia, Authorities y ejecucion simuladas. No certifica
autenticacion productiva, integracion con Core L1 ni aislamiento del proceso.

El flujo de Consumer Entry para operaciones Core es:

```text
Entry -> Evidence Provider -> Authorities -> Capability Binding -> Admission
      -> Dispatcher -> RuntimeApplication -> RuntimeOrchestrator
      -> CoreExecutionAdapter -> Core Client
```

La senal interna se crea despues de Admission y se vincula al objeto de la
operacion y, para Core, a su solicitud. Application, Orchestrator y el adapter
comprueban sus etapas; la senal de Core es de un solo uso y se revoca al
terminar el despacho. No es evidencia Core ni contiene permisos. `authorization`
se rechaza temporalmente desde Entry por falta de contexto confiable.

## Casos certificados

Las pruebas en
[runtime-boundary-certification.test.cjs](../../packages/runtime-infrastructure/test/runtime-boundary-certification.test.cjs)
ejercitan el orden del flujo simulado, llamadas directas sin admision,
reutilizacion y uso de la senal con otra operacion, rechazo de Admission y
bloqueo de `authorization`.

| Caso | Resultado |
|---|---|
| Flujo oficial con evidencia simulada | Permitido hasta Runtime simulado |
| Application directa sin senal | Unavailable |
| Orchestrator directo sin senal | Unavailable |
| Reutilizacion con otra operacion | Bloqueada durante el despacho |
| Adapter directo o solicitud Core reutilizada | Bloqueado |
| Senal Core aplicada a otra solicitud | Bloqueada incluso con datos iguales |
| Authorization sin contexto confiable | Unavailable antes de Authorities |

El adapter con el verificador oficial rechaza llamadas directas y reutilizacion
de solicitudes previamente admitidas.

## Limites pendientes

- Core Client sigue accesible directamente a codigo dentro del proceso y no
  esta protegido por esta senal.
- El constructor de `CoreExecutionAdapter` acepta un verificador inyectado y
  rechaza ejecuciones si falta; la composicion oficial inyecta el verificador de
  Application. Codigo que controle la composicion puede inyectar otro verificador.
- La composicion, las dependencias inyectadas y el codigo privilegiado dentro
  del proceso son confiables; la barrera no constituye un sandbox contra ellos.
- El provider y las Authorities oficiales permanecen fail-closed. La prueba
  positiva utiliza dobles controlados, no evidencia real verificada.
- La composicion admite un endpoint Core configurable; esta certificacion no
  establece una conexion con Core L1 real ni valida esa integracion.
- La validacion de capability se aplica a operaciones `core-execution` desde
  Consumer Entry y no interpreta `accion`.
