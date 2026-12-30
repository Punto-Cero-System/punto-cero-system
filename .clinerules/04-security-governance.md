# 04 — Seguridad y gobernanza

## Prohibido

- **Force push** en cualquier repositorio.
- **Eliminar ramas** sin autorización.
- **Modificar `main` directamente**.
- **Sobrescribir trabajo de otros agentes** (Codex, ChatGPT u otros).
- **Debilitar controles de seguridad** (RBAC, autorización, auditoría, TLS, contenedores).
- **Simular pruebas productivas** o certificar sin evidencia real.
- **Introducir autoridades ficticias**.
- **Desplegar producción sin certificación**.
- **Modificar la arquitectura aprobada sin autorización**.

## Secretos y datos

- Nunca publicar: secretos, credenciales, archivos de entorno privados (`*.env`, `*.env.*`, `*.local`), tokens, claves, datos de clientes ni artefactos innecesarios.
- Verificar `git status` y el contenido de cada commit antes del push.
- Si se detecta un secreto publicado, notificar de inmediato y coordinar la rotación.

## Coordinación

- Mantener ramas independientes y evitar conflictos con otros agentes.
- Registrar en `DECISION_LOG.md` toda decisión que afecte contratos compartidos, arquitectura o política.
- La revisión de cambios en contratos compartidos requiere la participación de System y de los consumidores afectados (ver `docs/governance/SYSTEM-CONSTITUTION.md`).

## Escalamiento

Solicitar intervención del propietario únicamente ante: bloqueos de permisos o credenciales, decisiones institucionales, gastos, operaciones destructivas o autorizaciones indispensables.
