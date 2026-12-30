# NEXT_ACTIONS.md — Próximas acciones

**Última actualización:** 2026-12-30 (CLINE-02 · baseline B1-CLOSURE-03)

## Estado productivo acreditado (conservado)

- Integración aislada: **PASS**.
- Cierre técnico B1: **38/41 criterios**.
- Diez ejecuciones universales positivas.
- Setenta evidencias persistentes recuperadas.
- Staging: **NOT READY**. Producción: **NO-GO**. No reiniciar fases anteriores.

## Bloqueos vigentes

1. **CI federado universal** — falta el job universal que cubra los nueve repositorios.
2. **Acceso privado a Governance** — lectura de Governance en Actions bloqueada (registrado en B1-CLOSURE-03).
3. **Custodia institucional** — pendiente formalización de custodia de claves/evidencias.
4. **Seguridad de imágenes** — avisos de seguridad de imágenes base requieren resolución antes de promoverlas.
5. **Infraestructura oficial** — pendiente aprovisionamiento/aceptación de proveedores de destino (PostgreSQL, MongoDB, PKI, Render/Vercel).
6. **Certificación de staging** — staging NOT READY hasta resolver 1–5.

## Acciones inmediatas recomendadas

1. **Revisar las ramas `development/cline-02-baseline`** (9 repositorios, publicadas por CLINE-02) y autorizar su continuidad hacia PE-01.
2. **Decidir el merge de las ramas `development/cline-02-baseline`** (contexto/configuración) vía PR (no se hace merge a `main` en esta fase).
3. **CI federado universal**: diseñar el job que ejecute build+test en los 9 repos y reporte evidencias centralizadas.
4. **Governance/Actions**: resolver el acceso privado para que CI pueda leer Governance.
5. **Seguridad de imágenes**: resolver avisos de las imágenes base (System Runtime, Governance, One, infraestructura).
6. **Higiene de build en `punto-cero-system`**: ampliar `.gitignore` (`.turbo/`, logs) y decidir limpieza de artefactos trackeados (requiere autorización).
7. **PE-01**: preparar la certificación de staging basada en el baseline B1-CLOSURE-03 (38/41) cuando los bloqueos 1–5 estén resueltos.

## Criterios de cierre de CLINE-02

- Baselines verificados y documentados (9 repos). ✅
- Clon oficial de Legal creado (`c:\Users\darwi\punto-cero-legal`) y clon histórico preservado. ✅
- Protocolo de agentes extendido a los 9 repositorios y publicado en `development/cline-02-baseline` (SHAs remotos verificados). ✅
- `reports/CLINE-02-FINAL-REPORT.md` publicado en `punto-cero-system` con SHAs remotos verificados. ✅
