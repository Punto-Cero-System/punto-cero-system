# Privileged Code Final Boundary

## Clasificacion deseada y exposicion real

| Superficie | Clasificacion deseada | Exposicion auditada |
|---|---|---|
| Universal Adapter | PUBLIC API para consumidores | Exporta `RuntimeUniversalAdapter` y aliases; no impone que otras APIs sean inaccesibles. |
| Runtime Application / Entry / Orchestrator / Authorities | INTERNAL | El paquete exporta clases y fabricas. Entry directo evita Universal Adapter pero conserva su pipeline; Application y Orchestrator directos requieren senal. La composicion permite inyectar dependencias. |
| Runtime Bridge | INTERNAL | Exporta `RuntimeBridge`, `RuntimeServiceAdapter` y `ContextTransformer`; consultas directas a servicios no prueban Admission. |
| Core Client | INTERNAL / privilegiado | El paquete exporta cliente y comunicacion; se puede llamar directamente sin la barrera de CoreExecutionAdapter. La composicion tambien expone una instancia. |

CoreExecutionAdapter se exporta desde Infrastructure y acepta un verificador
inyectado: en la composicion oficial usa la senal interna de un uso, pero
codigo privilegiado puede suministrar otro verificador. Los imports directos,
acceso a composicion y dependencias arbitrarias son rutas alternativas dentro
del proceso; no se afirma que sean explotables por un consumidor remoto.

No se cambian exports ni APIs en esta fase. La clasificacion es una politica
deseada, no enforcement. Para produccion se requiere controlar limites de
despliegue e inyeccion, acceso al cliente, integridad de contexto y
procedencia de evidence/resoluciones; un modulo del mismo proceso con
privilegios equivalentes no queda aislado por convenciones de imports.

Ver [transiciones](./RUNTIME-FINAL-STATE-CERTIFICATION.md) y
[frontera anterior](./PRIVILEGED-CODE-BOUNDARY.md).
