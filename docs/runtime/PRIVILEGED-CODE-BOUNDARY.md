# Limite de codigo privilegiado

## Clasificacion

| Categoria | Exposicion y limite actual |
|---|---|
| Publico permitido | Universal Adapter es la entrada recomendada para consumidores. No es una puerta unica impuesta por aislamiento de proceso. |
| Interno Runtime | Entry, Application, Orchestrator y Dispatcher son infraestructura del flujo oficial. Entry/Application/Orchestrator estan exportados; Entry directo omite Universal Adapter pero mantiene su pipeline. Bridge exporta consultas directas que no son prueba de Admission. |
| Privilegiado | Composicion, inyeccion de provider, Authorities, Admission y Core Client. `runtime-composition` devuelve `coreClient` y `universalAdapter`; Core Client y CoreExecutionAdapter son exportados por sus paquetes. |

El flujo oficial exige senales internas para Application, Orchestrator y
CoreExecutionAdapter. La ultima usa un verificador inyectado y falla si falta;
un llamador con privilegios puede instanciar el adaptador con un verificador
arbitrario o llamar Core Client directamente. La composicion puede inyectar
orquestadores, Authorities, providers o Admission alternativos. Ninguna de
estas superficies constituye aislamiento contra codigo del mismo proceso.

`ContextEnvelope` no certifica su procedencia y la fabrica inyectada de
Admission no recibe ni verifica resoluciones. La senal no protege frente a
mutacion de objetos compartidos, replay general ni acceso directo a Core Client.

## Pendiente

Definir fronteras operativas y de despliegue, control de dependencias y acceso
al cliente, procedencia e integridad del contexto, y pruebas con integraciones
autorizadas. No se propone seguridad imposible dentro del mismo proceso ni
se afirma que Universal Adapter sea la unica ruta tecnicamente accesible.
Ver [certificacion de transiciones](./RUNTIME-STATE-TRANSITION-CERTIFICATION.md).
