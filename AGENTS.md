# AGENTS.md — Punto Cero System

Protocolo permanente de agentes (Cline, Codex, ChatGPT) para el ecosistema Punto Cero System.

**Versión:** 1.0.0 — 2026-12-30
**Fuente de autoridad:** repositorios oficiales de la organización `Punto-Cero-System` en GitHub.
**Estado:** obligatorio. Todo agente que opere en este ecosistema debe leer y respetar este documento y las reglas de `.clinerules/`.

---

## 1. Repositorios oficiales

| # | Repositorio | Rol |
|---|-------------|-----|
| 1 | `punto-cero-system` | Platforma común (System L1): contratos, identidad, autorización, gateway, core, runtime, portal. Repositorio central de contexto de agentes. |
| 2 | `punto-cero-system-core` | Núcleo canónico de capacidades universales de System. |
| 3 | `punto-cero-platform-infrastructure` | Infraestructura de plataforma: contenedores, hardening, despliegue. |
| 4 | `punto-cero-governance` | Gobernanza del ecosistema y políticas transversales. |
| 5 | `punto-cero-system-ai` | System AI / Darwin. |
| 6 | `punto-cero-one` | Producto comercial One (consumidor de System). |
| 7 | `punto-cero-legal` | Consumidor L2 Legal. |
| 8 | `punto-cero-medical` | Consumidor L2 Medical. |
| 9 | `punto-cero-business` | Consumidor L2 Business. |

- GitHub es la fuente oficial de código, contexto, decisiones, evidencias y continuidad.
- VS Code y el filesystem local son únicamente entornos de ejecución.
- Está prohibido finalizar una tarea con cambios aprobados almacenados exclusivamente en local.
- Está prohibido transferir código mediante archivos ZIP.

## 2. Contexto compartido permanente

La continuidad entre ChatGPT, Cline y Codex se garantiza mediante los siguientes archivos en la raíz de `punto-cero-system`:

- `AGENTS.md` — este documento (reglas universales).
- `.clinerules/` — reglas operativas específicas.
- `PROJECT_CONTEXT.md` — arquitectura, productos y contratos del ecosistema.
- `CURRENT_STATE.md` — estado vigente de repositorios, ramas y SHAs.
- `TASK_REGISTRY.md` — registro de tareas y estado.
- `DECISION_LOG.md` — decisiones arquitectónicas y operativas.
- `NEXT_ACTIONS.md` — acciones pendientes y recomendadas.
- `reports/` — evidencias verificables y reportes de ejecución.

Evitar duplicar documentación existente. Antes de crear documentación, revisar `docs/` y los archivos de contexto.

## 3. Protocolo obligatorio por tarea

1. Consultar el estado remoto (`git fetch --prune`).
2. Sincronizar las referencias autorizadas.
3. Recuperar el contexto publicado.
4. Identificar el objetivo y los criterios de aceptación.
5. Registrar rama y SHA iniciales.
6. Crear rama de trabajo autorizada cuando corresponda (nunca en `main` directamente).
7. Implementar los cambios reales.
8. Ejecutar compilaciones y pruebas.
9. Revisar seguridad y compatibilidad contractual.
10. Actualizar el contexto.
11. Generar evidencias.
12. Crear commits coherentes.
13. Ejecutar push a GitHub.
14. Verificar que el SHA remoto coincide con el commit publicado.
15. Consultar GitHub Actions.
16. Publicar el informe final.

No declarar PASS si las pruebas necesarias no fueron ejecutadas.
No declarar una tarea publicada si el SHA remoto no fue verificado.

## 4. Seguridad y coordinación

**Prohibido:**
- Force push.
- Eliminar ramas sin autorización.
- Modificar directamente `main`.
- Sobrescribir trabajo de otros agentes (Codex, ChatGPT).
- Debilitar controles de seguridad.
- Simular pruebas productivas.
- Introducir autoridades ficticias.
- Desplegar producción sin certificación.
- Modificar la arquitectura aprobada sin autorización.
- Publicar secretos, credenciales, archivos de entorno privados, datos de clientes ni artefactos innecesarios.

Mantener ramas independientes y evitar conflictos con Codex y ChatGPT.

## 5. Autonomía y escalamiento

Trabajar de manera autónoma dentro del alcance autorizado. Resolver errores técnicos ordinarios sin interrumpir al propietario. Solicitar intervención únicamente ante bloqueos de permisos, credenciales, decisiones institucionales, gastos, operaciones destructivas o autorizaciones indispensables.

## 6. Informe obligatorio por ejecución

Cada ejecución deberá entregar:
- Identificador de tarea.
- Objetivo.
- Repositorios intervenidos.
- Ramas utilizadas.
- SHA inicial y final.
- Archivos modificados.
- Implementaciones realizadas.
- Compilaciones ejecutadas.
- Pruebas aprobadas, fallidas y omitidas.
- Hallazgos de seguridad.
- Commits publicados.
- Enlaces oficiales de GitHub.
- Estado de GitHub Actions.
- Bloqueos pendientes.
- Próximas acciones.
- Dictamen final: PASS, PARTIAL, FAIL o BLOCKED.

## 7. Referencias documentales

- `docs/governance/SYSTEM-CONSTITUTION.md` — constitución del sistema y límites de autoridad.
- `docs/architecture/` — arquitectura.
- `docs/contracts/` — contratos.
- `docs/security/` — seguridad.
- `docs/roadmap/` — hoja de ruta.
- `docs/reports/` — reportes de fases e sprints.
