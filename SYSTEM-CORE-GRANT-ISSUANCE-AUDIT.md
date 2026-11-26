# System Core Grant Issuance Audit

Fecha: 2026-11-02  
Alcance: auditoría del pipeline y fuentes de gobierno; solo lectura

## 1. Resumen

packages/execution-orchestration contiene CoreExecutionPipeline, que recibe resolvers, providers, AuthorizationEngine, ExecutionGrantIssuer y CoreAuditSink por inyección. Valida identidad resuelta, organización, workspace, membership, licencia, entitlement, asignación de consumer y decisión de AuthorizationEngine. Solo devuelve un grant después de ALLOW; en caso de fallo deniega y registra el fallo.

No hay providers productivos conectados. Las implementaciones localizadas son providers configurados en memoria, inicializados con registros explícitos al construirlos. El issuer produce un DTO unsigned. La fase anterior añadió issuer/audience opcional y una copia JSON payload_binding, pero no una firma ni prueba de procedencia. El pipeline no envía el grant a Runtime/Bridge.

## 2. Componentes auditados

| Componente | Existe hoy | Estado observado | Falta para producción |
|---|---|---|---|
| CoreExecutionPipeline | Sí, packages/execution-orchestration/src/CoreExecutionPipeline.ts | Orquesta por dependencias inyectadas y falla cerrado ante ausencias/multiplicidad | Composition root y providers con fuentes reales; integración de signer |
| IdentityProvider/Resolver | Sí, contratos Foundation y clases Configured* en context-engine | Registros Map en memoria; subject-provider se mapea a referencia Core explícita | Frontera real de autenticación, mapping persistente, ciclo de vida y revocación |
| OrganizationProvider/Resolver | Sí, contratos y clases ConfiguredOrganizationProvider/CoreOrganizationResolver | Registros Map explícitos; el resolver exige organización activa y owner_reference | Fuente persistente, administración y auditoría de provisioning |
| WorkspaceProvider/Resolver | Sí, contratos y clases ConfiguredWorkspaceProvider/CoreWorkspaceResolver | Registros Map explícitos y verificación de pertenencia a Organization | Provisioning y almacenamiento real, control de cambios y aislamiento operativo |
| MembershipResolver | Sí, ConfiguredMembershipResolver en context-engine | Filtra registros configurados en memoria por identity/org/workspace | Fuente persistente y administración de membresías/estados |
| LicenseProvider | Sí, ConfiguredOrganizationLicenseProvider en system-commercial | Lista de licencias explícita en Map, sin datos precargados | Sistema real de provisioning/estado/renovación/revocación y persistencia |
| EntitlementResolver | Sí, ConfiguredWorkspaceEntitlementResolver en system-commercial | Busca una tupla exacta workspace/license/capability en Map | Provisioning comercial real y política de límites/cuotas |
| ConsumerAssignmentResolver | Sí, ConfiguredWorkspaceConsumerAssignmentResolver en consumer-registry | Asignación explícita, en memoria | Fuente y ciclo de vida duraderos, si se requiere en producción |
| AuthorizationEngine | Sí, inyectado desde consumer-registry | Pipeline invoca authorizeCore con evidencia resuelta; requiere configuración explícita | Fuente de políticas/versiones productiva y publicación/cambio auditado |
| ExecutionGrantIssuer | Sí, packages/execution-orchestration/src/ExecutionGrantIssuer.ts | Emite grant DTO después de ALLOW; grant_id deriva de request_id; audiencia es opcional; payload_binding es snapshot JSON; sin firma | Firma Core, nonce/ID único, contrato canónico, key_id, algoritmo, hash firmado y manejo de llaves |
| CoreAuditSink | Interfaz requerida por pipeline | La interfaz exige registrar; implementación inyectada, no se demuestra persistencia durable | Audit store/outbox durable, retención e integridad |

## 3. Flujo actual del pipeline

1. Valida referencias request y authenticated_subject explícitos; no fabrica identidad.
2. Resuelve Identity mediante provider_reference + subject_reference ya autenticados por un System Entry que aún no existe en el repositorio.
3. Resuelve Organization activa y Workspace activo perteneciente a esa organización.
4. Exige exactamente una membership activa de organización y una de workspace.
5. Busca exactamente una licencia de organización activa que incluya la capability.
6. Resuelve entitlement exacto para workspace, licencia y capability.
7. Deniega si hay límites configurados porque no existe evaluador de cuotas.
8. Requiere asignación activa del consumer al workspace.
9. Pide una decisión al AuthorizationEngine de Core.
10. En ALLOW emite DTO y registra evento de auditoría; ante errores retorna DENY.

El pipeline no importa Runtime ni Runtime Bridge. No es una ruta E2E ni demuestra que una solicitud se ejecute.

## 4. Estado de datos y fuentes

Las clases ConfiguredIdentityProvider, ConfiguredOrganizationProvider, ConfiguredWorkspaceProvider, ConfiguredMembershipResolver, ConfiguredOrganizationLicenseProvider, ConfiguredWorkspaceEntitlementResolver y ConfiguredWorkspaceConsumerAssignmentResolver convierten listas proporcionadas por el composition root en Map locales. No se encontró driver de base de datos, API externa, migración, almacenamiento persistente ni seed productivo para esos datos.

Los providers no contienen registros predeterminados. Esto evita afirmar identidad, organización, workspace, licencia o entitlement inventados; también significa que el pipeline solo puede operar con registros suministrados explícitamente por quien lo construya.

El reporte Foundation de implementación confirma que no existe autenticación real, persistencia, fuente productiva de políticas ni provisioning real. Los límites/cuotas hacen que el pipeline deniegue por falta de evaluador.

## 5. Dependencias y límites

La dirección de dependencia auditada es:

- contracts declara interfaces y datos Foundation;
- context-engine implementa providers configurados de identidad/organización/workspace/membership y depende de contracts;
- system-commercial implementa provider configurado de licencia y resolver de entitlement;
- consumer-registry aporta asignación de consumer y AuthorizationEngine;
- execution-orchestration consume contracts y AuthorizationEngine.

No se encontró en el pipeline una importación de Runtime o Bridge. No se observó una fuente de tokens/credenciales en CoreExecutionPipeline; authenticated_subject es una afirmación de su invocador y la interfaz exige que venga de una frontera autenticada confiable.

## 6. Brechas para emisión confiable

1. Un System Entry debe autenticar al sujeto y producir authenticated_subject verificado.
2. Deben seleccionarse y conectar fuentes persistentes/productivas para identity, organization, workspace, membership, license y entitlement; no usar proveedores con datos ficticios.
3. Deben configurarse fuente/versionado de policy y evaluador de límites si se permitirán licencias con cuotas.
4. ExecutionGrant requiere emisión firmada, audience obligatoria, key_id, algoritmo permitido, hash de payload canónico, nonce/replay y timestamps.
5. El pipeline debe firmar solo después de la decisión Core ALLOW; falla cerrado si signer, audit requerido o configuración trust no está disponible.
6. El receptor Runtime debe verificar con claves públicas de confianza preconfiguradas, no con claves provistas en el grant.
7. Falta composición y transporte Core → Bridge → Runtime; el pipeline hoy solo devuelve el objeto grant.
8. El binding existente es una copia JSON del payload, no un digest firmado ni prueba de integridad ante manipulación coordinada.

## 7. Conclusión de auditoría

CoreExecutionPipeline existe y usa dependencias inyectadas para efectuar la decisión. La base de contratos está presente, pero los providers auditados son configuraciones in-memory y el issuer no firma. No hay evidencia de provisioning productivo ni de un trust layer operativo. La implementación siguiente debe agregar autoridad criptográfica al Core sin trasladar policy al Runtime y no debe afirmar “grant confiable” hasta verificar firma, audiencia, binding y replay en Runtime.

No se modificó código, datos, verticales, Runtime ni certificaciones durante esta auditoría. No hubo commits ni pushes.
