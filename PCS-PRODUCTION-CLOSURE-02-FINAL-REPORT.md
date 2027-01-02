# PCS-PRODUCTION-CLOSURE-02 — Informe de cierre técnico

1 de enero de 2027, hora de Colombia. **PARTIAL — FEDERATED LAB PASS — STAGING NOT READY — PRODUCTION NO-GO.**

## Resultado ejecutivo

Se publicaron y verificaron las referencias de los nueve repositorios en `development/pcs-production-closure-02`. La segunda campaña federada de One, Runtime, Core, Governance de laboratorio, PostgreSQL y MongoDB pasó íntegramente en la CI privada de Core. No es una instalación de staging ni una certificación institucional. Se conserva el bloqueo del Blueprint y no se desplegó ni se creó infraestructura facturable.

La primera campaña firmada reprodujo una saturación a 50 solicitudes (50 HTTP 503, sin admisión observada). Se corrigió Runtime para adquirir capacidad antes de consultar disponibilidad remota y agrupar exclusivamente las consultas en vuelo de la misma composición, sin guardar una autorización ni un resultado de disponibilidad completado. La segunda campaña no mostró resultados inciertos bajo carga normal. Los fallos inyectados intencionalmente se cuentan aparte.

## Concurrencia real firmada

| Solicitudes | HTTP 200 con EVIDENCED | HTTP 429 sin admisión ni nonce | Inconsistencias |
| ---: | ---: | ---: | ---: |
| 1 | 1 | 0 | 0 |
| 5 | 5 | 0 | 0 |
| 10 | 10 | 0 | 0 |
| 25 | 10 | 15 | 0 |
| 50 | 10 | 40 | 0 |
| Total | 36 | 55 | 0 |

91 solicitudes firmadas, 36 ejecuciones confirmadas y 252 referencias de evidencia correlacionadas en la campaña. Las 55 respuestas 429 son rechazo controlado ANTES de consumir prueba o admitir; no son ejecuciones ni acreditan capacidad de ejecutar 50 operaciones simultáneas. No hubo 502/503 anómalos en esas cinco cohortes ni reintentos automáticos. Además: cuatro ejecuciones universales positivas independientes, diez ventanas de interrupción verificadas, 24 denegaciones esperadas, recuperación de PostgreSQL y cinco fábricas TLS verificadas; la restauración comparó 305 filas de la vista de recuperación y evidencias. Los 502 de interrupciones intencionales no se incluyen como fallos de carga normal.

La prueba independiente de PostgreSQL con registros sintéticos de ledger ejercitó 91 admisiones distintas en cohortes de 1/5/10/25/50 y 637 evidencias, las cuatro categorías persistentes de recuperación y UNKNOWN, y una sola admisión para diez intentos simultáneos de una misma solicitud. El mismo identificador en organización/espacio independiente permaneció aislado. No atribuir esas filas sintéticas a operaciones firmadas ni sumar ambos ensayos.

## Inventario final y CI

| Repositorio | SHA de rama técnica | GitHub Actions | Dictamen |
| --- | --- | --- | --- |
| punto-cero-system | [0d1b28c989c5dc83678f87469b6c0b4548809b13](https://github.com/Punto-Cero-System/punto-cero-system/commit/0d1b28c989c5dc83678f87469b6c0b4548809b13) | [53223519474](https://github.com/Punto-Cero-System/punto-cero-system/actions/runs/53223519474) | PASS (187 pruebas y contenedor) |
| punto-cero-system-core | [d49d30798da7c716d1c123913b07ff5d0fcae3c2](https://github.com/Punto-Cero-System/punto-cero-system-core/commit/d49d30798da7c716d1c123913b07ff5d0fcae3c2) | [53223551119](https://github.com/Punto-Cero-System/punto-cero-system-core/actions/runs/53223551119), [53223551169](https://github.com/Punto-Cero-System/punto-cero-system-core/actions/runs/53223551169), [53223551171](https://github.com/Punto-Cero-System/punto-cero-system-core/actions/runs/53223551171), [53223551196](https://github.com/Punto-Cero-System/punto-cero-system-core/actions/runs/53223551196) | PASS (CI, PostgreSQL, federación baseline y universal) |
| punto-cero-platform-infrastructure | [302972385c144eb188cf2f1c03b64a67fd7da876](https://github.com/Punto-Cero-System/punto-cero-platform-infrastructure/commit/302972385c144eb188cf2f1c03b64a67fd7da876) | [53223568895](https://github.com/Punto-Cero-System/punto-cero-platform-infrastructure/actions/runs/53223568895), [53223568773](https://github.com/Punto-Cero-System/punto-cero-platform-infrastructure/actions/runs/53223568773), [53223568794](https://github.com/Punto-Cero-System/punto-cero-platform-infrastructure/actions/runs/53223568794) | PARTIAL (110 pruebas PASS; Markdown y seguridad de imágenes FAIL) |
| punto-cero-governance | [b5697f015720ed998f890b71a0c786f072c7adb0](https://github.com/Punto-Cero-System/punto-cero-governance/commit/b5697f015720ed998f890b71a0c786f072c7adb0) | [53222993664](https://github.com/Punto-Cero-System/punto-cero-governance/actions/runs/53222993664) | PASS aislado (33 pruebas y contenedor; mandato institucional pendiente) |
| punto-cero-one | [701ec8b3d38add24cbe4eac189253044c3eeb526](https://github.com/Punto-Cero-System/punto-cero-one/commit/701ec8b3d38add24cbe4eac189253044c3eeb526) | [53223621356](https://github.com/Punto-Cero-System/punto-cero-one/actions/runs/53223621356) | PASS focalizado (3/3 jobs; advertencias de pares React) |
| punto-cero-system-ai | [86184aca24cc3d1017778244a3b16a07e6088469](https://github.com/Punto-Cero-System/punto-cero-system-ai/commit/86184aca24cc3d1017778244a3b16a07e6088469) | [53222988347](https://github.com/Punto-Cero-System/punto-cero-system-ai/actions/runs/53222988347) | PASS focalizado (255 PASS, 5 omitidas; proveedor/staging no acreditados) |
| punto-cero-legal | [36c2945dc9933c9f585d92de2ce42866b8f81e4d](https://github.com/Punto-Cero-System/punto-cero-legal/commit/36c2945dc9933c9f585d92de2ce42866b8f81e4d) | [53223001378](https://github.com/Punto-Cero-System/punto-cero-legal/actions/runs/53223001378) | PASS focalizado (7 pruebas asistente y build) |
| punto-cero-medical | [a365481c88ec29cbac7e4bd179467d1986552bb8](https://github.com/Punto-Cero-System/punto-cero-medical/commit/a365481c88ec29cbac7e4bd179467d1986552bb8) | [53222998262](https://github.com/Punto-Cero-System/punto-cero-medical/actions/runs/53222998262) | PASS focalizado (30 pruebas adaptador y build) |
| punto-cero-business | [68865fd194568d4ace1e8ffacbe14f75af8e3683](https://github.com/Punto-Cero-System/punto-cero-business/commit/68865fd194568d4ace1e8ffacbe14f75af8e3683) | [53223006069](https://github.com/Punto-Cero-System/punto-cero-business/actions/runs/53223006069) | PASS focalizado (47 pruebas, tipos, lint y build) |

La rama documental de este informe se separa del SHA técnico de System para no cambiar los artefactos de la campaña acreditada. Las referencias fijadas dentro de la campaña federada usan System 0d1b28c989c5dc83678f87469b6c0b4548809b13, One b84ab3adb91fe4b2c903d9e4f6210e607a7d5af5 y Governance 24f7d14fecb6523af5ccf6f69449837e84fd0c6c; las ramas finales de One y Governance añaden únicamente CI y un ajuste al ensayo de revocación, no modifican el código runtime utilizado en esa campaña.

## Correcciones y límites

- System: control de presión anterior a comprobación de disponibilidad; coalescencia de consultas en vuelo; regresiones de límite y ausencia de caché completada. CI y contenedor aprobados sobre el SHA final.
- Core: pruebas reales de PostgreSQL con migraciones oficiales, verificación de unicidad y reconciliación por ámbito; pruebas firmadas y oráculo de carga que exige evidencia para cada 200 y ausencia de admisión y nonce para cada 429. Se corrigió el pin de System y se añadió la cohorte 1 al ensayo Compose 05F. El perfil Compose completo no se ejecutó en esta sesión; la federación de procesos reales y servicios de datos sí.
- Governance: la credencial preexistente de GitHub App permitió el checkout privado en la CI privada de Core. Se aprobaron pruebas y contenedor. No se creó autoridad, decisión ni mandato institucional.
- One: se ajustó el ensayo de revocación al secreto montado como archivo. El portal se construyó con Yarn 1.22.22 y yarn.lock congelado, el gestor declarado por el proyecto. El intento npm estricto reveló conflictos de dependencias React (testing-library y day-picker); no se publicó una migración de dependencias no validada. Las advertencias de pares permanecen como deuda.
- Legal, Medical y Business: compilaciones y sus regresiones focalizadas aprobadas, sin alta federada de los consumidores ni recorrido de cliente real.
- AI: compilación, tipos, lint, escaneo de secretos y pruebas locales aprobados; 5 pruebas omitidas de entorno/servicios externos, proveedor vivo y conocimiento institucional no acreditados.
- Infrastructure: 110 pruebas nativas aprobadas, controles de estructura y referencias a secretos aprobados. El linter actualizado y ejecutado con Node 24 detectó 1991 hallazgos en 265 documentos históricos; no se reescribió el historial documental. Escáner de imágenes ejecutado por digest inmutable, sin ocultar hallazgos.

## Seguridad de imágenes — HOLD

| Imagen | Digest del registro | Alta | Crítica |
| --- | --- | ---: | ---: |
| postgres:17 | sha256:00bac32e99d4924150fa2a55aa5ae7ef0cea493b04f9484af55219ca20152a57 | 115 | 2 |
| mongo:7 | sha256:2e7d41a1f44c2298ee549ab9be485f1e09fc80864b39d55b2a738d7bd8651208 | 89 | 1 |

Se verificó que las etiquetas actuales todavía resuelven a los digests previamente retenidos. Trivy 0.77.0 reportó los tres hallazgos críticos: componentes Go y libxml2 (sin versión corregida listada para este último en el resultado). Los conteos son hallazgos, no CVE deduplicados ni una inferencia de explotabilidad. No se modificaron los pins de release ni se aceptaron excepciones.

## Puertas restantes

1. Reconstrucción y verificación de imágenes candidatas corregidas, inventario, digest y rollback; la política de seguridad continúa en HOLD.
2. Mandato, custodio y publicación de Governance con aceptación institucional y revocación. El servicio de prueba no representa una autoridad real.
3. Repetir el perfil Compose 05F completo con las fuentes fijadas en un entorno autorizado para los repositorios privados; prueba de capacidad sostenida y reversión sobre imágenes aprobadas.
4. Validar las quince puertas de staging, presupuesto, infraestructura, DNS, PKI, orígenes, secretos, backups, alarmas y conectividad externa. El Blueprint queda sin aplicar.
5. Completar alta oficial de los consumidores, recorrido de un cliente de cada vertical, aislamiento, licencias y revocación externa. Validar las cinco pruebas omitidas de AI y proveedor vivo autorizado. Mantener One como entrada y propiedad del dominio por vertical.
6. Aceptación comercial e institucional, condiciones de privacidad, soporte, billing y decisión de release.

**Dictamen:** cierre técnico federado en laboratorio PASS bajo la política de capacidad definida. No equivale a 50 ejecuciones aceptadas simultáneamente ni a staging real. Cierre de producción y comercialización bloqueados. No se usó force push, no se modificó main y no se publicaron credenciales ni datos de clientes. Los cambios fueron realizados por la conexión oficial de GitHub y comprobados por SHA; no desde VS Code.
