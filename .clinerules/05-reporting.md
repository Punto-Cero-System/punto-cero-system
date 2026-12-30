# 05 — Informes y evidencias

Cada ejecución de tarea debe producir un informe con las siguientes secciones:

1. **Identificador de tarea** — ID único (ej. `CLINE-00`).
2. **Objetivo** — qué se debía lograr y criterios de aceptación.
3. **Repositorios intervenidos** — lista con URLs oficiales.
4. **Ramas utilizadas** — rama base y rama de trabajo.
5. **SHA inicial y final** — SHA del punto de partida y del commit publicado (verificado remoto).
6. **Archivos modificados** — lista exacta.
7. **Implementaciones realizadas** — descripción de los cambios.
8. **Compilaciones ejecutadas** — comandos y resultados reales.
9. **Pruebas** — aprobadas, fallidas y omitidas, con evidencia.
10. **Hallazgos de seguridad** — riesgos detectados y acciones.
11. **Commits publicados** — hashes y mensajes.
12. **Enlaces oficiales de GitHub** — repo, rama, commit.
13. **Estado de GitHub Actions** — workflows y resultado.
14. **Bloqueos pendientes** — obstáculos con estado.
15. **Próximas acciones** — siguientes pasos recomendados.
16. **Dictamen** — PASS, PARTIAL, FAIL o BLOCKED, con justificación.

## Reglas

- El dictamen PASS exige: compilaciones y pruebas necesarias ejecutadas, commit publicado y SHA remoto verificado.
- Las evidencias deben ser verificables desde GitHub (enlaces a commits, ramas y workflows).
- El informe se almacena en `reports/` (raíz) o `docs/reports/`, con nombre `TAREA-*`.
