# Runtime Final State Certification

> Informe historico. La validacion estructural posterior y sus limites se
> describen en [estado actual](./RUNTIME-STATE-MACHINE-FINAL.md).

## Dictamen

**BLOCKED para produccion; certificacion parcial con dobles.** Los estados
siguientes son hitos observables, no una maquina de estados persistida ni un
contrato publico nuevo.

| Estado conceptual | Evidencia actual en el flujo oficial |
|---|---|
| RECEIVED | Universal Adapter entrega la solicitud a Consumer Entry. |
| CONTEXT_ACCEPTED | Entry valida la forma del contrato; esto no acredita identidad ni contexto. |
| AUTHORITIES_RESOLVED | Provider y Authorities simulados completan las seis resoluciones; Core exige ademas Capability Binding. |
| ADMISSION_GRANTED | AdmissionPolicy acepta principal y resoluciones proyectadas; se invoca la fabrica inyectada. |
| EXECUTION_ALLOWED | Entry emite senal interna para la operacion; Application y Orchestrator la verifican en secuencia. |
| CORE_EXECUTION_REQUESTED | CoreExecutionAdapter consume una senal de uso unico y llama al cliente simulado. |
| COMPLETED / FAILED | El resultado del cliente simulado se devuelve o su error se propaga. No se registra un estado durable. |

```text
RECEIVED -> CONTEXT_ACCEPTED -> AUTHORITIES_RESOLVED
  -> ADMISSION_GRANTED -> EXECUTION_ALLOWED -> CORE_EXECUTION_REQUESTED
  -> COMPLETED / FAILED
```

## Resultados y limites

- En la composicion controlada, la ejecucion no pasa sin Evidence, resoluciones
  y Admission; Authority unavailable/rejected o Admission rejected impiden
  llegar al cliente simulado.
- La senal de operacion es consumida y no se reutiliza despues de exito o
  fallo. La senal del adaptador Core tampoco queda reutilizable tras fallo.
  Esto no certifica antirreplay de solicitudes o evidencia.
- La metadata y el payload no sustituyen al provider en la ruta probada.
- **No certificado:** una fabrica de Admission privilegiada puede devolver
  `{ systemContext: {} }` y la operacion Core llega al cliente simulado;
  Application y Orchestrator no validan integridad del envelope. El rechazo
  de resoluciones incompletas por Admission no subsana este contraejemplo.
- Una dependencia privilegiada puede reemplazar provider, Authorities,
  orquestador o Admission. No se afirma que ninguna ruta arbitraria del mismo
  proceso respete el ciclo.

Evidencia ejecutable:
[transiciones](../../packages/runtime-infrastructure/test/runtime-state-transition-certification.test.cjs),
[frontera Runtime](../../packages/runtime-infrastructure/test/runtime-boundary-certification.test.cjs)
y [HTTP local con dobles](../../apps/system-runtime/test/runtime-untrusted-context-certification.test.cjs).
No prueban usuarios, evidencia criptografica, Core real ni produccion.

## Bloqueos

Validar integridad y procedencia del contexto admitido; vincular solicitud,
evidencia y resoluciones; integrar Authorities reales existentes; definir
replay y aislamiento; resolver transporte HTTP y repetir certificacion con
integraciones autorizadas. Ninguna de estas medidas se implementa en esta
certificacion.
