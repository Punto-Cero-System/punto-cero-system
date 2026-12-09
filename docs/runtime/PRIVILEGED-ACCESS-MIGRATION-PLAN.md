# Privileged Access Migration Plan

## Clasificacion objetivo

| Superficie | Clasificacion deseada | Situacion actual |
|---|---|---|
| Universal Adapter | PUBLIC para consumidores | Exportado; recomendado, pero no es la unica ruta accesible. |
| Runtime Application, Entry y Authorities | INTERNAL | Clases y fabricas exportadas; Entry puede llamarse directamente. |
| Runtime Bridge | INTERNAL | Exporta consultas y servicios que pueden invocarse sin Admission. |
| Core Client y composicion | INTERNAL privilegiado | Cliente y comunicacion exportados; la composicion expone una instancia. |

Las senales de uso unico protegen Application, Orchestrator y el
CoreExecutionAdapter en la composicion oficial. No impiden que codigo
privilegiado invoque Core Client o configure otro verificador, provider,
orquestador o Admission. No se afirma aislamiento dentro del mismo proceso.

## Migracion propuesta

1. Inventariar consumidores reales de los exports existentes y definir una
   politica de acceso y una ruta de migracion compatible.
2. Evaluar `package.json` exports y entradas internas explicitas para limitar
   imports no soportados; advertir y migrar consumidores antes de restricciones
   que rompan compatibilidad.
3. Definir limites de dependencia: consumidores solo hacia Universal Adapter;
   Application no depende de Infrastructure; composicion concentra la
   inyeccion privilegiada. Bridge y Core Client permanecen internos.
4. Evaluar reglas lint y build que detecten imports prohibidos y dependencias
   ciclicas; probar primero en modo de reporte antes de bloquear.
5. Para aislamiento efectivo, evaluar limites de proceso y controles
   operativos/de despliegue. Una regla de imports por si sola no bloquea
   codigo privilegiado dentro del mismo proceso.
6. Certificar las rutas soportadas, restricciones, compatibilidad y excepciones
   antes de retirar exports. No conectar Core real sin autorizacion.

Este plan no cambia exports, reglas ni APIs. Ver
[frontera auditada](./PRIVILEGED-CODE-FINAL-BOUNDARY.md).
