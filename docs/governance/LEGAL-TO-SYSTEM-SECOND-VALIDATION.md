# Legal → System — Segunda Validación Técnica

**Proyecto auditado:** Punto Cero System  
**Repositorio System:** C:\Users\darwi\punto-cero-system  
**Repositorio de origen:** C:\Users\darwi\Documents\punto-cero-legal  
**Documento de origen:** docs/governance/LEGAL-TO-SYSTEM-MIGRATION-RECONCILIATION.md  
**Tipo:** auditoría estática comparativa, solo lectura.  
**Rama System auditada:** migration/legal-to-system, HEAD 37a24a6.  
**Rama Legal auditada:** migration/legal-to-system, HEAD 80b1ef6.  

## 1. Resumen ejecutivo

La conclusión del informe original —migración parcial y duplicada, con cobertura estimada del 44,44 %— está sustentada en lo esencial, pero requiere dos correcciones:

1. No es cierto que no exista evidencia de migración física. El historial Git de System contiene commits explícitos `feat: migrate ... from Legal to System` que añadieron 12 archivos Python de backend. Esos archivos no son copias byte a byte de Legal: fueron reescritos/separados en capas Core L1 / System / Vertical. Hubo migración física parcial y transformadora.
2. El 44,44 % no debe leerse como porcentaje de archivos migrados ni como calidad. Es un promedio simple de nueve áreas de fundación. Ninguna cumple simultáneamente autoridad única, integración operativa, persistencia productiva y evidencia reproducible; bajo el criterio MIGRATED_COMPLETE, el cierre efectivo es 0 %.

Hallazgos confirmados: System contiene implementaciones parciales reales; la persistencia productiva es inexistente para estos flujos; la integración operativa de extremo a extremo es inexistente; existen pruebas unitarias para algunos componentes TS, pero no E2E ni Python de persistencia.

Regla de autoridad respetada: Punto Cero Legal se mantiene intacto. Legal conserva expedientes, casos, firmas, clientes, procesos jurídicos, workflows, roles profesionales y facturación. System solo centraliza responsabilidades universales.
## 2. Alcance real de la primera auditoría

La primera auditoría comparó inventarios/reportes históricos con el snapshot de System y Legal, comparó SHA-256 de ocho pares de archivos homónimos y clasificó responsabilidades. Su alcance fue estático y comparativo.

Límites que siguen vigentes:

- No se ejecutaron pruebas ni builds.
- No se verificó un entorno desplegado.
- No se consultaron secretos.
- El worktree de System no está limpio: hay cambios locales y numerosos archivos sin rastrear en backend/, packages/ y raíz. Los archivos Python adicionales de backend/ (workspace_foundation.py, workspace_resolver.py, identity_resolution_service.py, authorization_core_service.py, etc.) no están rastreados por Git y, por lo tanto, no forman parte del baseline reproducible aunque existan en disco.
- El historial visible de Legal termina en 80b1ef6 y no muestra renombres hacia System; la migración física se evidencia, en cambio, por commits de System que añaden archivos nuevos.

Por tanto, esta segunda validación no certifica autoría ni integración; describe el snapshot de trabajo.

## 3. Matriz de validación por componente

Leyenda: Física = evidencia Git/archivo de migración o reimplementación; Funcional = equivalencia observable; Integración = conexión real con otros componentes; Persistencia = store productivo; Pruebas = tests presentes (no ejecutados). Escala: 0 ausente, 25 parcial/declarativo, 50 fundación, 75 integrado pero no productivo, 100 cerrado.

| # | Componente | Existe en Legal | Existe en System | Física | Funcional | Integración | Persistencia | Pruebas | Estado recomendado |
|---|---|---|---|---:|---:|---:|---:|---:|---|
| 1 | Identidad global | Sí | Sí | 75 | 50 | 0 | 0 | 25 | DUPLICATED / parcial |
| 2 | Resolución de identidad | Sí | Sí | 25 | 50 | 0 | 0 | 0 | DUPLICATED |
| 3 | Contexto global y sesión | Sí | Sí | 75 | 50 | 25 | 0 | 0 | MIGRATED_PARTIAL |
| 4 | Organizaciones | Sí | Sí | 50 | 50 | 0 | 0 | 25 | MIGRATED_PARTIAL |
| 5 | Workspaces | Sí | Sí | 50 | 50 | 0 | 0 | 0 | MIGRATED_PARTIAL |
| 6 | Membresías | Sí | Sí | 50 | 50 | 0 | 0 | 0 | MIGRATED_PARTIAL |
| 7 | Capacidades | Sí | Sí | 75 | 50 | 0 | 0 | 0 | DUPLICATED |
| 8 | Autorización | Sí | Sí | 75 | 50 | 0 | 0 | 25 | MIGRATED_PARTIAL |
| 9 | Registro de consumidores | Sí | Sí | 0 | 50 | 0 | 0 | 25 | DUPLICATED |
| 10 | Adaptadores universales | Sí | Sí | 0 | 50 | 0 | 0 | 25 | DUPLICATED |
| 11 | Licencias y entitlements | No como Core (billing Legal) | Sí | 0 | 50 | 0 | 0 | 0 | MIGRATED_PARTIAL |
| 12 | Eventos y auditoría | Sí | Sí | 75 | 50 | 0 | 0 | 0 | MIGRATED_PARTIAL |
| 13 | Resolución de entrada global | Sí | Sí | 75 | 50 | 25 | 0 | 0 | DUPLICATED |

Ningún componente alcanza 100 en todas las dimensiones; por lo tanto ninguno se considera MIGRATED_COMPLETE.

## 4. Evidencias concretas (rutas y archivos)

### 4.1 Migración física evidenciada por Git (System)

Commits en migration/legal-to-system que añaden archivos Python desde Legal:

- 5f83b7b — backend/models/identity.py
- a62c327 — backend/models/user.py
- bc5f12f — backend/models/authorization.py
- 214a3eb — backend/models/capability_registry.py
- 1c76af0 — backend/models/core_event.py
- 6c4125a — backend/models/registry.py
- 8be9f5a — backend/services/identity_core_service.py
- 4086f9b — backend/services/core_session_context_builder.py
- b172f8b — backend/services/global_entry_resolver.py
- c2d436b — backend/models/core_context.py
- 8bf377a — backend/models/identity_context.py
- 37a24a6 — backend/models/global_entry_context.py

Evidencia de transformación, no copia exacta: identity.py Legal tiene 212 líneas y System 245; los hashes SHA-256 difieren entre Legal, commit y working tree. Los archivos migrados incorporan separación explícita Core L1 / System / Vertical.

### 4.2 Componentes existentes en System (implementados o reimplementados)

- Contratos TS: packages/contracts/src/foundation/index.ts y subdirectorios identity, organization, workspace, membership, licensing, consumer, execution.
- Providers configurables en memoria: packages/context-engine/src/governance/CoreProviders.ts.
- Autorización: packages/consumer-registry/src/authorization/AuthorizationEngine.ts y AuthorizationEngine.tests.ts.
- Licencias/entitlements: packages/system-commercial/src/governance/OrganizationLicenseProvider.ts.
- Consumer registry: packages/consumer-registry/src/registry/index.ts.
- Universal adapter: packages/universal-adapter/src/transport/AdapterRuntimeMapper.ts.
- Persistencia (solo interfaces): packages/infrastructure/postgres/postgres-adapter.ts, postgres-repository-adapter.ts.

### 4.3 Legal (origen, intacto)

- backend/models/identity.py, user.py, authorization.py, capability_registry.py, core_event.py, registry.py, core_context.py, identity_context.py, global_entry_context.py, core_session_context.py, workspace_context.py, workspace_foundation.py.
- backend/services/identity_resolution_service.py, identity_mapping_service.py, global_entry_resolver.py, core_session_context_builder.py, identity_core_service.py.
- backend/migrations/001_add_organization_support.py (MongoDB).
- backend/core/registry/* (Core Registry en memoria).

### 4.4 Archivos System sin rastrear relevantes (no reproducibles por Git)

- backend/models/authorization_foundation.py, core_session_context.py, vertical_context.py, workspace_context.py, workspace_foundation.py.
- backend/services/authorization_core_service.py, core_authorization_runtime.py, core_context_consumer.py, identity_bridge_service.py, identity_mapping_service.py, identity_resolution_service.py, user_identity_core_service.py, vertical_context_binder.py, workspace_resolver.py.

Estos existen en disco pero no están en el baseline Git; se tratan como evidencia de trabajo, no como entrega versionada.

## 5. Diferencias entre migración física y reimplementación

### 5.1 Migración física (evidencia Git)

Afecta 12 archivos Python del backend, añadidos como commits dedicados sobre el commit inicial. Son archivos nuevos en System, no renombres detectables desde Legal por Git, pero su contenido y nombres corresponden a responsabilidades históricas de Legal. La migración fue transformadora: se separaron responsabilidades Core L1 / System / Vertical y se eliminaron dependencias de dominio jurídico/vertical.

### 5.2 Reimplementación (sin evidencia de migración archivo por archivo)

- Contratos y providers TypeScript de packages/contracts, packages/context-engine, packages/system-commercial, packages/consumer-registry, packages/universal-adapter.
- Servicios Python adicionales no rastreados (workspace_resolver.py, authorization_core_service.py, identity_resolution_service.py, etc.), que parecen creados en System como nuevas fundaciones, no movidos desde Legal.
- packages/infrastructure/postgres/*, que son interfaces de puerto, no implementaciones productivas.

### 5.3 Conclusión de esta sección

No toda implementación en System proviene de Legal. Parte es migración física transformada (12 archivos), parte es reimplementación nativa de System (contratos TS, providers configurables), y parte es fundación nueva sin conexión operativa. Por eso no debe hablarse de migración completa ni de reconstrucción desde cero: existe base reutilizable que debe reconciliarse, no duplicarse.

## 6. Duplicaciones y autoridad recomendada

| Responsabilidad | Original (Legal) | Implementación que debe ser autoridad | Legal conserva | System debe centralizar |
|---|---|---|---|---|
| Identidad global | backend/models/identity.py (Legal) | System, tras reconciliar modelo canónico y persistencia | Referencias y datos de perfil jurídico | Identidad canónica, mappings legacy, proveedores externos |
| Resolución de identidad | identity_resolution_service.py (Legal) | System, con fuente canónica y auditoría | Login/credenciales actuales hasta transición | Resolución issuer/subject, mappings explícitos |
| Contexto global/sesión | Modelos Legal | System (Core L1) | Contexto de dominio jurídico | Estructura neutral, selección explícita de workspace |
| Organizaciones | Registry Legal | System | Organización legal/firma como vertical | Organización/tenant universal, owner, membresías |
| Workspaces | Registry Legal | System | Workspace de práctica jurídica | Workspace universal, estado, vertical |
| Membresías | Registry Legal | System | Roles profesionales de firma | Membresía global y scope |
| Capacidades | capability_registry.py Legal | System | Capabilities de dominio jurídico | Catálogo/versionado de referencias y publicación |
| Autorización | authorization.py Legal + RBAC profesional | System (AuthorizationEngine) | RBAC de expedientes/casos | Decisión global fail-closed por evidencia |
| Consumer registry | Snapshots/adapters Legal | System | Adaptadores de dominio | Registro, lifecycle, assignment |
| Adaptadores | core_consumer_adapters Legal | System (Universal Adapter) | Proyección de evidencia de dominio | Contrato neutral y transporte |
| Licencias/entitlements | Billing/suscripciones Legal (semántica distinta) | System | Facturación de honorarios/servicios jurídicos | Licencia/entitlement de acceso a producto |
| Eventos/auditoría | core_event.py Legal | System | Eventos de dominio jurídico | Eventos transversales de identidad/acceso |
| Entrada global | global_entry_resolver.py Legal | System (Core L1) o One, por decisión | Entrada a espacios de práctica | Derivación de destino desde contexto validado |

Regla obligatoria: no se propone eliminar componentes de Legal hasta demostrar que sus dependencias fueron sustituidas y que la vertical sigue funcionando. Legal debe continuar funcionando y conservar expedientes, casos, firmas, clientes, procesos jurídicos y workflows propios.

## 7. Estado real de persistencia

### 7.1 Búsqueda realizada

Se revisó el repositorio completo (no solo packages/infrastructure/postgres) en busca de:

- Migraciones SQL: ninguna.
- Esquemas de base de datos: ninguno relacional.
- Modelos persistentes con ORM: ninguno (no SQLAlchemy, Prisma, etc.).
- Repositorios concretos: ninguno.
- Conexiones PostgreSQL/MongoDB: ninguna operativa en System.
- Queries/transacciones: ninguna.
- Configuración de entornos con DB: no verificada como operativa.
- Tests de persistencia: ninguno.

### 7.2 Hallazgo

- packages/infrastructure/postgres/postgres-adapter.ts define PostgresConfig, PostgresPoolConfig, PostgresResult (interfaces).
- packages/infrastructure/postgres/postgres-repository-adapter.ts define interfaces de repositorio (IdentityRepositoryAdapter, OrganizationRepositoryAdapter, etc.) con métodos any | null y sin implementación.
- Legal usa MongoDB (motor) y tiene una migración 001_add_organization_support.py. System no contiene ninguna migración equivalente; no existen migraciones 001-008 ni otras en System.
- Todos los providers inspeccionados (ConfiguredIdentityProvider, ConfiguredWorkspaceProvider, ConfiguredMembershipResolver, ConfiguredOrganizationLicenseProvider, DefaultConsumerRegistry) operan sobre Map en memoria y requieren datos inyectados.

### 7.3 Conclusión de persistencia

La persistencia productiva para identidad, organización, workspace, membresía, consumer, license, entitlement y audit en System es 0 %. Las interfaces de repositorio son fundación de puerto, no persistencia. No confundir interfaces/configuración/adaptadores declarativos con persistencia productiva.

## 8. Estado de pruebas

Pruebas presentes (no ejecutadas en esta auditoría):

- packages/consumer-registry/src/authorization/AuthorizationEngine.tests.ts (autorización).
- packages/context-engine/src/models/Identity.tests.ts, Tenant.tests.ts, Authorization.tests.ts (contratos).
- packages/consumer-registry/src/models/ConsumerRegistry.test.ts, ConsumerRegistry.tests.ts, ConsumerUniversal.tests.ts, createConsumerUniversal.tests.ts.
- packages/consumer-registry/src/bootstrap/initial-consumers.tests.ts, certification/*.
- packages/universal-adapter/src/models/AdapterTests.ts.
- packages/runtime-contracts/tests/test_models.py (único test Python).
- AuthTests.ts en raíz (no clasificado como suite integrada).

Ausencias relevantes:

- No hay tests Python para identity/registry/context/workspace/authorization services.
- No hay tests end-to-end que demuestren request consumer con identidad/workspace/license/assignment correlacionados.
- No hay tests de persistencia, concurrencia, aislamiento multi-tenant ni backup/restore.

Por lo tanto, la evidencia de pruebas es parcial y no ejecutada; su presencia no equivale a funcionamiento verificado.

## 9. Porcentaje revisado y metodología

### 9.1 Porcentaje original

El informe original calculó 44,44 % como promedio simple de ocho áreas con fundación al 50 % más persistencia/API/e2e al 0 %, dividido por 9. Ese cálculo es aritméticamente reproducible, pero no es una medida de migración física ni de calidad; mezcla fundación, integración y persistencia en un solo número.

### 9.2 Porcentaje revisado propuesto

Se proponen tres métricas separadas, en lugar de un único porcentaje:

1. Cobertura de fundación/contratos (implementación visible): 44,44 %. Reproducible como promedio de las nueve áreas del informe original. Se mantiene como estimación de planificación.
2. Migración física de artefactos Python de Legal a System: 12 de 14 archivos tracked de backend = 85,7 % de los archivos Python tracked actuales, pero esos 12 archivos representan solo una fracción de la superficie universal de Legal (modelos/servicios seleccionados), no el conjunto completo. Además, son versiones transformadas, no copias idénticas.
3. Cierre efectivo end-to-end (MIGRATED_COMPLETE): 0 %. Ningún componente cumple simultáneamente autoridad única, integración operativa, persistencia productiva y pruebas reproducibles. Bajo el criterio de 100 % definido por el propio informe original, ningún área está cerrada.

### 9.3 Por qué no se presenta un único porcentaje general

Un porcentaje único oculta que la integración operativa y la persistencia productiva son 0 %. Presentarlo como "44,44 % migrado" podría interpretarse como avance funcional real, cuando en realidad significa "44,44 % de fundación visible, sin cierre operativo". La medición más precisa es la matriz por componente y por dimensión de la sección 3.

## 10. Brechas confirmadas

1. No existe persistencia productiva para identidad, organización, workspace, membresía, consumer, license, entitlement ni audit.
2. No existe API/servicio/composition root que una autenticación, provisioning, persistencia, autorización y entrega de contexto.
3. El adapter universal sustituye identidad por consumerId (`AdapterRuntimeMapper.ts`, línea `identity_reference: request.consumerId`), lo que bloquea la integración real.
4. Los providers de System son configurables en memoria y requieren datos inyectados; no hay fuente durable.
5. No hay un único contrato canónico reconciliado para identity/organization/workspace/membership/context entre Legal y System; hay archivos homónimos con contenidos distintos.
6. No hay pruebas end-to-end ni Python de persistencia.

## 11. Brechas no demostradas o pendientes de evidencia

1. No se demostró si los 12 archivos migrados son usados por algún servicio/API o solo existen como fundación.
2. No se demostró si System ya tiene algún consumidor real conectado (Legal/Medical/Business/One) más allá de contratos y adapters.
3. No se demostró si existen configuraciones de entorno o infraestructura externa (DB, secretos) no visibles en el repositorio.
4. No se demostró si los archivos sin rastrear de backend/ fueron generados por trabajo previo o por esta auditoría; no se les atribuye autoría.
5. No se demostró equivalencia semántica campo por campo entre los archivos homónimos de Legal y System (solo hashes y lectura parcial).
6. No se demostró si las pruebas TS compilan/ejecutan en el snapshot actual (no se ejecutaron).

## 12. Orden técnico recomendado para cerrar las brechas

1. Acordar autoridad y baseline limpio: System vs Core, con ramas reproducibles; no modificar Legal.
2. Reconciliar contratos/modelos duplicados (identity, organization, workspace, membership, context, events) y definir un contrato canónico por responsabilidad.
3. Corregir el adapter para transportar identidad autenticada explícita, no consumerId.
4. Conectar identidad System a un proveedor de autenticación y resolver mappings legacy de forma controlada y auditable.
5. Crear repositorios durables y schema versionado para identity, organization, workspace, membership, consumer, license, entitlement y audit (PostgreSQL u otro), con migraciones y transacciones.
6. Implementar provisioning/administración de organization y workspace, incluyendo owner y membresías iniciales.
7. Unificar consumer registry y assignment con capabilities/policies persistentes.
8. Conectar AuthorizationEngine con fuentes persistentes y una única policy authority.
9. Definir límites comerciales: billing Legal vs license/entitlement System.
10. Revisar profiles, RBAC, audit y core-event archivo por archivo (System, Legal o compartido con owner).
11. Integrar adapters de cada consumer y ejecutar suites en CI desde checkout reproducible.
12. Ejecutar y documentar pruebas unitarias, de integración y persistencia antes de declarar cualquier componente migrado.

## 13. Conclusión

### Qué se puede considerar migrado

- La definición y cobertura técnica de responsabilidades universales: contratos neutrales, resolvers/providers configurables, AuthorizationEngine, estructuras de contexto y modelos/servicios Python migrados (12 archivos).
- La separación arquitectónica Core L1 / System / Vertical en varios modelos y servicios.
- La fundación de persistencia como interfaces de puerto (sin implementación).

### Qué no se puede considerar migrado

- Ningún componente como MIGRATED_COMPLETE.
- Ninguna persistencia productiva.
- Ninguna integración operativa de extremo a extremo.
- Ninguna prueba ejecutada/reproducible que demuestre funcionamiento completo.

### Dictamen final

System recibió parte de la definición y cobertura técnica de responsabilidades universales, incluyendo migración física parcial y transformadora de 12 artefactos Python, pero no está demostrado que haya recibido y cerrado toda la migración que le corresponde. La transferencia funcional está parcial y duplicada, no completa. No se recomienda reconstruir de cero ni borrar/modificar componentes de Legal: primero reconciliar autoridad, reutilizar las bases existentes y comprobar la integración canónica. Legal permanece dueño de expedientes, clientes, procesos, documentos, firmas, roles profesionales y facturación jurídica.

