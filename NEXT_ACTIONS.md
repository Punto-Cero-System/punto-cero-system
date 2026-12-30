# NEXT_ACTIONS.md — Próximas acciones

**Última actualización:** 2026-12-30

## Acciones inmediatas recomendadas

1. **Revisar el clon local de `punto-cero-legal`** (bloqueo registrado):
   - Realinear el remote al org oficial `Punto-Cero-System` o clonar `Punto-Cero-System/punto-cero-legal` (`main=80b1ef6e`).
   - Requiere autorización del propietario antes de tocar el clon.

2. **Higiene de build en `punto-cero-system`:**
   - Ampliar `.gitignore` para excluir `.turbo/`, logs de build y `node_modules` (los `.turbo/*.log` están trackeados).
   - Decidir con el propietario si eliminar los `.turbo/*.log` del historial en un commit separado y autorizado.

3. **Rama de trabajo CLINE-00 (`chore/agent-protocol-cline00`):**
   - Revisar el commit publicado.
   - Autorizar merge a `sync/system-2026-12-28` o `main` mediante PR si corresponde.

4. **Despliegue del protocolo a los otros 8 repositorios (opcional, requiere autorización):**
   - Agregar `AGENTS.md` y `.clinerules/` en core, infrastructure, governance, ai, one, legal, medical, business.

5. **CI en `punto-cero-system`:**
   - Considerar agregar `.github/workflows` (build + test) en el repo central; hoy no existen.

6. **Verificar acceso de escritura GitHub:**
   - El push de la rama CLINE-00 confirmará permisos de escritura; documentar el resultado.

## Criterios de cierre

- CLINE-00 se considerará cerrado cuando: el commit esté publicado en `chore/agent-protocol-cline00`, el SHA remoto coincida, y el informe final esté registrado en `reports/CLINE-00-EXECUTION-REPORT.md`.
