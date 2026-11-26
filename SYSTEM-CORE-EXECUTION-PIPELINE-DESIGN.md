# SYSTEM CORE EXECUTION PIPELINE DESIGN

Fecha de auditoría: 2026-11-02  
Alcance de lectura: packages/contracts, packages/runtime-contracts, packages/consumer-registry, packages/universal-adapter, packages/runtime-bridge y packages/system-runtime.  
Tipo de entrega: diseño técnico; no implementa código.

## 1. Resumen ejecutivo

Este diseño aplica las decisiones arquitectónicas aprobadas:

- System Core es la autoridad de decisión del ecosistema.
- AuthorizationEngine en TypeScript es la única autoridad que emite la decisión final de autorización.
- System Runtime en Python no vuelve a autorizar. Verifica criptográficamente el ExecutionGrant, ejecuta la instrucción autorizada y registra el resultado.
- Runtime Bridge es transporte neutral: mueve el sobre firmado sin crear, cambiar ni evaluar permisos.
- ExecutionGrant es la frontera verificable entre la decisión del Core y la ejecución Runtime.

La ruta actual aún no cumple esas condiciones. Hay contratos de request/response, motores TypeScript de autorización y licensing en Consumer Registry, un Adapter que instancia su propio registro y motor, un Bridge de transporte y un CoreRuntime Python que incluye su propio Authorization Runtime. No se encontró un contrato de grant, proveedor real de identidad/organización/workspace/licencia, verificador del grant ni host que componga y publique el pipeline completo.

La recomendación es ubicar la orquestación en un paquete interno gobernado por Core y recibir solicitudes desde un host propio de System Core. El Adapter será una frontera de entrada delgada. Cada etapa debe fallar cerrada y dejar evidencia correlacionada. No se debe enviar al Runtime una solicitud que no tenga un grant firmado por Core.

## 2. Estado actual auditado

| Área | Existe hoy | Límite observado |
|---|---|---|
| packages/contracts | Tipos conceptuales de identidad y referencias. | No constituye un proveedor ni una fuente de identidad verificada. types/identity.ts contiene marcadores como %type% y %status%; no es un contrato listo para producción. |
| packages/runtime-contracts | Contratos TypeScript/Python para RuntimeRequest, RuntimeResponse, Identity, Context, Authorization, Capability, Audit y Execution, además de schemas JSON. | No contiene ExecutionGrant, firma, claims de issuer/audience, digest de payload ni protocolo de replay. RuntimeAuthorization representa una decisión informativa y no un grant verificable. |
| packages/consumer-registry | Registro de consumidores en memoria, bootstrap declarativo, AuthorizationEngine TypeScript y LicensingEngine TypeScript. | Registro y licencias no tienen provisioning persistente conectado. AuthorizationEngine verifica consumer registrado, identidad/contexto no vacíos y capability declarada; no resuelve una identidad real, workspace ni licencia y no emite grants. |
| packages/universal-adapter | Normalización de solicitudes y RuntimeBridgeClient. | adapter.ts construye un registro y AuthorizationEngine propios; la ruta pasa identidad vacía a checkAuthorization, no invoca LicensingEngine y luego despacha al Bridge. Eso no es un Composition Root de Core. El mapper puede asignar consumerId a una referencia de identidad, pero eso no prueba identidad. |
| packages/runtime-bridge | Modelos neutrales BridgeRequest/BridgeResponse, transporte HTTP/IPC y controles de transporte. | El request Bridge actual no contiene ExecutionGrant ni prueba de autorización. El transporte valida su propio contrato y mueve datos; no compone el System Runtime ni autentica la decisión de Core. |
| packages/system-runtime | CoreRuntime Python con etapas de Gateway, Consumer Registry, Identity, Context, Authorization, Capability y observabilidad. | Incluye AuthorizationRuntime Python, que hoy toma decisiones propias. No se observó un verificador de ExecutionGrant que sustituya esa decisión para el flujo gobernado por Core. Tampoco se identificó aquí un host HTTP integrado con el transporte del Bridge. |

### Componentes presentes, faltantes y de alcance limitado

Presentes: modelos neutrales de Runtime; registro declarativo/in-memory de consumidores; AuthorizationEngine y LicensingEngine TypeScript; adaptador de consumo; cliente/transportes de Bridge; componentes Python de ejecución, contexto, identidad, autorización, capability y auditoría.

Faltantes para el flujo aprobado: proveedor real de identidad; resolución/provisioning real de organización y workspace; provisioning persistente de licencias; capability catalog con fuente gobernada; contrato y emisor de ExecutionGrant; firma y gestión de claves; Runtime Grant Verifier; Composition Root del host Core; una ruta de ejecución Runtime conectada al Bridge que no vuelva a decidir autorización; auditoría correlacionada de extremo a extremo.

Prototipos o límites actuales: referencias de identidad no equivalen a autenticación; el registro/licensing en memoria no equivale a provisioning; RuntimeAuthorization no equivale a ExecutionGrant; los controles HTTP del Bridge protegen transporte y tamaño/versionado, no conceden permiso; la ruta Python actual de autorización debe quedar fuera del flujo de decisión para solicitudes con grant.

## 3. Arquitectura propuesta

La composición recomendada separa tres responsabilidades:

1. System Core Host / Composition Root  
   Nuevo punto de entrada del Core, propuesto en apps/system-core/src/server.ts. Autentica la sesión de entrada mediante el proveedor configurado, construye los proveedores y servicios gobernados, carga el pipeline e inyecta dependencias. No contiene reglas verticales ni ejecuta capacidades de producto.

2. Core Execution Pipeline  
   Módulo interno Core, propuesto en packages/execution-orchestration/services/CoreExecutionPipeline.ts. Orquesta resoluciones y motores existentes, conserva resultados, detiene el flujo ante cualquier rechazo y solicita el grant únicamente después de una decisión ALLOW. El paquete de orquestación queda fuera del alcance de auditoría de este documento; antes de implementarlo se debe confirmar su estado e integración. Esta propuesta no declara que el módulo esté actualmente listo.

3. System Runtime y Runtime Bridge  
   El Core entrega un sobre de ejecución con la solicitud y el grant firmado. Bridge lo transporta sin modificarlo. Un verificador dentro de la frontera del Runtime valida firma, expiración y correspondencia con la solicitud; después el Runtime ejecuta y registra el resultado. El verificador confirma autenticidad e integridad del permiso ya emitido: no recalcula políticas ni emite una autorización nueva.

El System Runtime Python actual contiene una etapa AuthorizationRuntime. Para el camino de ejecución con grant, esa etapa de decisión debe dejar de ejecutarse. Debe usarse un verificador técnico de grant independiente. Ningún resultado Python de autorización debe sobreescribir o complementar como segunda decisión el resultado TypeScript.

### Composition Root

El host de System Core debe cargar e inyectar:

- proveedor de identidad y sesión autenticada;
- proveedores de organización y workspace/contexto;
- Consumer Registry y su bootstrap gobernado;
- fuente/provisionador de licencias y LicensingEngine;
- catálogo/proveedor de capabilities;
- AuthorizationEngine TypeScript;
- servicio de firma de grants con claves protegidas fuera del código;
- auditoría Core;
- RuntimeBridgeClient y configuración del endpoint Runtime.

El host no debe contener decisiones de autorización duplicadas, lógica de Legal/Medical/Business/One, reglas comerciales incrustadas en el Adapter, valores de identidad por defecto ni claves privadas embebidas. El Universal Adapter y el Portal no son el Composition Root del Core.

## 4. Flujo operativo completo

Request  
↓  
Identity Resolution  
↓  
Organization Resolution  
↓  
Workspace Resolution  
↓  
License Resolution  
↓  
Capability Resolution  
↓  
AuthorizationEngine TypeScript  
↓  
ExecutionGrant Issuer  
↓  
Runtime Bridge  
↓  
Runtime Verification  
↓  
Execution  
↓  
Audit Event

Cada paso tiene una salida explícita. La siguiente etapa solo se ejecuta si la anterior produce evidencia válida.

| Etapa | Responsabilidad | Entrada → salida | Autoridad | Fallos posibles |
|---|---|---|---|---|
| 1. System Entry | Validar forma del request y asociarlo a una sesión autenticada. No confiar en referencias de identidad enviadas por una vertical. | Request + contexto autenticado → solicitud Core normalizada y request_id de correlación. | Host/Core. | Contrato inválido, sesión ausente o request_id repetido/inconsistente: rechazar antes de resolver. |
| 2. Identity Resolution | Resolver el principal desde una fuente real y comprobar estado/atributos de autenticación. | Subject de sesión → identity_reference verificada. | Identity Provider conectado por Core. | Identidad ausente, desconocida, inactiva o no verificable: DENY; no usar consumer_id como identidad. |
| 3. Organization Resolution | Resolver pertenencia y organización activa para esa identidad. | Identity + selector solicitado → organization_reference validada. | Provider de organización/Core. | Organización inexistente, no relacionada o ambigua: DENY. |
| 4. Workspace Resolution | Confirmar que el workspace existe, pertenece a la organización y está habilitado para el request. | Identity + organization + selector → workspace/context resuelto. | Provider de workspace/contexto del Core. | Workspace ausente, inactivo o de otro tenant: DENY. No usar default. |
| 5. License Resolution | Obtener la licencia provisionada para el sujeto de licencia definido por el modelo de producto Core y revisar vigencia/estado. | Organization/workspace/consumer según política aprobada → license_reference y estado. | Licensing Provider + LicensingEngine Core. | Sin licencia, suspendida, vencida, revocada o subject ambiguo: DENY. |
| 6. Capability Resolution | Resolver la capability canónica y confirmar que está registrada, habilitada para el consumer y cubierta por licencia. | Request capability + consumer + license → capability_reference canónica y estado. | Capability/Consumer Registry y LicensingEngine Core. | Capability desconocida, no declarada, inválida o no licenciada: DENY. |
| 7. AuthorizationEngine | Tomar la única decisión final considerando evidencia de identidad, organización, workspace, consumer, acción, capability y licencia. | Evidencia resuelta → ALLOW o DENY con policy/evidence references. | AuthorizationEngine TypeScript en System Core. | DENY, UNKNOWN, evidencia incompleta o error del motor: detener; UNKNOWN equivale a DENY. |
| 8. ExecutionGrant Issuer | Emitir un grant firmado solo si la autorización es ALLOW y el evento de decisión quedó registrado. Vincularlo a una ejecución concreta. | Decisión ALLOW + claims resueltos + digest del request → ExecutionGrant firmado. | Servicio de grants de System Core. | Clave/firma no disponible, claims inconsistentes o auditoría previa fallida: no emitir ni despachar. |
| 9. Runtime Bridge | Transportar el sobre firmado Core→Runtime. Preservar bytes/campos firmados y correlación; no conceder ni reinterpretar permiso. | Request de ejecución + grant → mismo sobre entregado al Runtime. | Transporte neutral. | Error de red, versión no soportada, body inválido o timeout: no afirmar ejecución exitosa; permitir conciliación por request/grant id. |
| 10. Runtime Verification | Verificar issuer confiable, firma, versión, audience, expiración, binding con identidad/org/workspace/consumer/capability/action y digest, además de anti-replay/revocación definida por protocolo. | Sobre recibido → grant aceptado o rechazado, con razón técnica. | Runtime valida criptográficamente la autoridad del Core; no reevalúa política. | Firma/claims inválidos, expirado, audiencia incorrecta, request alterado, replay o key desconocida: rechazar antes de ejecutar y auditar. |
| 11. Execution | Ejecutar la instrucción admitida por el Runtime Gateway y producir resultado operacional. | Request cuya prueba fue verificada → execution_id, estado y resultado. | System Runtime. | Error operacional o timeout: registrar failed/unknown; no convertirlo en ALLOW/DENY de política. |
| 12. Audit Event | Correlacionar request, resoluciones, decisión, grant, verificación y ejecución. | Eventos Core y Runtime con request_id/grant_id → registro de auditoría consultable. | Core para decisión/issuance; Runtime para verificación/ejecución. | Antes del dispatch, falta de auditoría Core obligatoria bloquea. Si falla el envío central tras ejecutar, Runtime conserva registro durable/outbox y reporta entrega pendiente; no oculta el resultado ejecutado. |

El sujeto al que pertenece una licencia (organización, workspace o consumer) debe fijarse en el modelo de provisioning antes de desplegar la etapa 5. El pipeline no debe inferirlo ni usar el consumer como sustituto silencioso.

## 5. Responsabilidades por capa

| Capa | Puede hacer | No puede hacer |
|---|---|---|
| System Core Host | Autenticar entrada, componer providers/engines, proteger configuración y publicar System Entry. | Ejecutar política vertical o delegar la decisión final a Runtime Python. |
| Core Execution Pipeline | Resolver dependencias, invocar en orden engines/providers, exigir fail-closed, emitir correlación y pedir grant tras ALLOW. | Crear identidades/licencias ficticias, reinterpretar resultados del motor o despachar sin grant. |
| Identity/Organization/Workspace/License Providers | Leer/provisionar registros según autoridad y devolver referencias/estado verificables. | Sustituir AuthorizationEngine o autorizar directamente una ejecución. |
| AuthorizationEngine TypeScript | Emitir la única decisión final ALLOW/DENY con evidencia Core. | Emitir por sí solo un grant sin la etapa firmante ni la auditoría; consumir datos no resueltos como evidencia real. |
| ExecutionGrant Issuer | Firmar claims aprobados y de vida corta después de ALLOW. | Cambiar la decisión, inventar claims o firmar grants para verticales por autoridad delegada. |
| Runtime Bridge | Transportar el sobre y reportar estado de transporte. | Autorizar, licenciar, alterar el payload/grant o crear grants. |
| System Runtime Python | Verificar autenticidad/integridad/validez temporal y destinatario del grant, ejecutar, registrar resultado. | Decidir permisos, cambiar capabilities, asignar licencias, crear identidades o volver a autorizar la solicitud. |
| Verticales | Solicitar capacidades y ejecutar sus funcionalidades tras respuesta gobernada; declarar sus capabilities dentro del mecanismo de Core. | Crear identidad global, asignar licencias globales, emitir grants globales o saltarse System Entry/Core. |
| Universal Adapter | Normalizar solicitudes y dirigirlas a System Entry; traducir respuesta sin elevar autoridad. | Instanciar autoridad aislada, decidir ALLOW final, crear registros o enviar solicitudes directas sin grant. |

## 6. Seguridad

### ExecutionGrant y frontera de confianza

El grant debe ser un artefacto firmado por Core, de versión explícita y destinado al Runtime esperado. El contrato conceptual debe incluir al menos:

- grant_id único y request_id de correlación;
- issuer fijo de System Core y audience del Runtime destinatario;
- identity_reference, organization_reference, workspace_reference y consumer_reference resueltos;
- capability_reference canónica, action y license_reference;
- context_reference si forma parte de la ejecución;
- issued_at, expires_at y key_id;
- contract_version, algoritmo de firma permitido y firma;
- digest criptográfico del contenido de ejecución para impedir sustituir el payload tras autorizarlo;
- nonce/jti o equivalente para impedir replay.

El detalle canónico de serialización y algoritmo debe fijarse en el contrato técnico de ExecutionGrant antes de implementación. El Runtime debe confiar en claves públicas configuradas por un canal seguro; la clave privada permanece bajo custodia del Core. No se permiten claves por defecto, downgrade silencioso ni aceptar grants de issuer/audience desconocidos.

La verificación de firma prueba que Core emitió esos claims y que el sobre no fue alterado. No equivale a una segunda autorización. El Runtime puede rechazar el grant por firma, expiración, audiencia, integridad, replay o revocación técnica; no puede sustituir los claims por su propia política.

### Expiración, revocación y replay

Usar grants de vida corta, límites temporales estrictos y protección anti-replay. Toda revocación debe originarse en Core y reflejarse mediante un mecanismo verificable por Runtime; la comprobación de revocación es validación de vigencia del grant, no reevaluación de permisos. Definir idempotencia y conciliación por request_id/grant_id para timeouts en los que no se sabe si Runtime ejecutó.

### Auditoría y datos sensibles

Core debe registrar resoluciones, resultado de cada motor, decisión, policy reference y grant_id sin volcar secretos ni payloads sensibles innecesarios. Runtime debe registrar validación y resultado con los mismos identificadores. Los eventos deben distinguir claramente una decisión de política Core de un rechazo técnico de verificación Runtime y de un fallo de ejecución.

## 7. Manejo de errores y fail-closed

- Identidad, organización o workspace inexistente/no verificable: DENY y sin grant.
- Consumer no registrado, capability desconocida o capability no habilitada: DENY y sin grant.
- Licencia ausente, vencida, suspendida o no aplicable al sujeto: DENY y sin grant.
- AuthorizationEngine responde DENY, UNKNOWN o error: no firmar y no llamar al Bridge.
- Firmante, key store o auditoría obligatoria no disponible: no emitir grant ni despachar.
- Bridge fuera de servicio/contrato incompatible: informar error de transporte con correlación; no reportar éxito Runtime.
- Grant inválido o no vinculable al request: Runtime rechaza antes de ejecutar y crea evento técnico de rechazo.
- Error durante ejecución: Runtime responde estado failed/error; no cambia el resultado histórico de autorización.
- Timeout ambiguo: consultar/reconciliar el mismo request_id/grant_id antes de reintentar una operación no idempotente.
- Auditoría central caída después de ejecución: persistir evento localmente con entrega pendiente/outbox durable. La respuesta debe distinguir ejecución y estado de entrega de auditoría.

En ningún caso se sustituyen referencias ausentes por default, consumer_id, identidad vacía u otro valor derivado.

## 8. Integración con Runtime y resolución de doble autorización

### Contrato de transporte

Los contratos actuales RuntimeRequest y BridgeRequest no contienen ExecutionGrant. RuntimeRequest incluye consumer, identity_reference, capability, action, payload y timestamp; el sobre Bridge añade correlación de ejecución y payload. Ninguno demuestra que Core autorizó esos campos. RuntimeResponse.authorization tampoco reemplaza la prueba firmada.

La integración futura debe definir una envoltura versionada que lleve de forma inseparable:

- request de ejecución canónico;
- ExecutionGrant firmado;
- correlación request_id/grant_id;
- versión de contrato y referencias necesarias para Runtime;
- digest que coincida con los claims firmados.

Bridge debe preservar el sobre opaco. Su validación de forma/transporte no debe confundirse con la verificación de autoridad, que corresponde al Runtime.

### TypeScript AuthorizationEngine y Python AuthorizationRuntime

Autoridad: AuthorizationEngine TypeScript dentro de System Core. Su resultado es la única decisión de autorización de negocio.

Runtime Python: la etapa actual AuthorizationRuntime no participa como decisor en la ruta que recibe un ExecutionGrant. El Runtime incorpora un ExecutionGrantVerifier técnico que valida firma, emisor, audience, tiempo, integridad y replay. No invoca un motor alternativo para decidir si la capability está permitida.

Migración necesaria: crear la ruta gobernada por grant; rechazar solicitudes sin grant; quitar/bypassear explícitamente la decisión Python de esa ruta; conservar la evidencia de verificación; no tener fallback que acepte requests legacy sin grant. La ruta antigua no se debe presentar como compatible con la autoridad aprobada.

Los controles del Bridge y del Runtime no generan una decisión contradictoria: pueden impedir transporte/ejecución si detectan un error de contrato o de integridad, pero no pueden transformar un DENY de Core en ALLOW. El Runtime solo recibe grants cuando Core ya decidió ALLOW.

## 9. Roadmap de implementación

1. Diseño aprobado: aprobar este flujo, claims mínimos, modelo de errores, límites de confianza y sujeto de licencia.
2. Identity Provider: conectar autenticación/identidad real y resolver el subject sin defaults.
3. Workspace Provider: provisionar organizaciones/workspaces y validar membresía/relación.
4. License Provisioning: definir propietario de licencia, provisioning persistente, vigencia y revocación; conectar LicensingEngine a esos datos.
5. ExecutionGrant Contract: formalizar schema/versionado, firma, canonicalización, audience, expiración, digest, key rotation y anti-replay.
6. Core Execution Pipeline: implementar Composition Root y orquestación Core; adaptar Universal Adapter como entrada delgada; autorizar una sola vez en TypeScript.
7. Runtime Integration: conectar Bridge a System Runtime, introducir Grant Verifier y retirar la decisión Python de esta ruta; auditar y conciliar resultados.
8. Certificación: solo ejecutar pruebas E2E reales con evidencia de resolución, ALLOW TypeScript, licencia, grant firmado/verificado y resultado Runtime. Cambiar cualquier estado de certificación únicamente con esa evidencia y autorización correspondiente.

Cada paso debe tener contratos y evidencia revisables; no se debe declarar completado por mocks o llamadas directas al Bridge.

## 10. Riesgos y bloqueos

| Riesgo/bloqueo | Efecto | Mitigación de diseño |
|---|---|---|
| Identidad no resuelta desde fuente real | Falsos ALLOW o atribución incorrecta. | Sesión autenticada y proveedor real; rechazar referencias aportadas sin verificación. |
| Organization/workspace sin provisioning | Aislamiento de tenant/contexto no demostrable. | Resolver relación y estado con Provider Core antes de evaluar. |
| LicensingEngine solo en memoria | Estado perdido/inconsistente y revocación incompleta. | Provisioning persistente y política explícita del sujeto de licencia. |
| AuthorizationEngine actual de alcance reducido | ALLOW actual no prueba política completa. | Evolucionarlo con evidencia ya resuelta y reglas de Core antes del pipeline productivo. |
| AuthorizationRuntime Python decide de nuevo | Dos fuentes de decisión y resultados contradictorios. | Desconectarlo del camino con grant; reemplazar su función por verificación criptográfica. |
| Adapter posee registro/motor privados | Bypass o decisiones no compartidas con Core. | Hacer de Adapter una frontera cliente hacia System Entry gobernado. |
| Grant no existe en contratos actuales | Bridge puede transportar una solicitud sin prueba de autorización. | Versionar y validar una envoltura de ejecución con grant obligatorio. |
| Payload no ligado criptográficamente al grant | Sustitución del contenido después de ALLOW. | Firmar digest canónico y verificarlo antes de ejecutar. |
| Claves comprometidas o replay | Ejecución no autorizada aunque el grant parezca válido. | Custodia/rotación de claves, vida corta, nonce y revocation feed verificable. |
| Timeout entre Bridge y Runtime | Resultado incierto y posible doble ejecución. | Idempotencia, deduplicación y conciliación por ids correlacionados. |
| Auditoría fragmentada | No se puede probar el flujo E2E. | Eventos Core y Runtime con request_id/grant_id y retención durable. |

### Bloqueos actuales para implementación

- No hay proveedor conectado de identidad, organización o workspace.
- No hay provisioning persistente de licencias ni decisión documentada sobre su sujeto.
- No existe esquema/firmante/verificador de ExecutionGrant en los seis paquetes auditados.
- Adapter aún contiene autoridad local y no transporta grant.
- Runtime Python aún tiene un Authorization Runtime decisor.
- No se constató un host integrado que una System Core, Bridge y ejecución Runtime con auditoría común.

## Próximo paso recomendado

Aprobar este diseño y cerrar primero las decisiones de Identity, Workspace y sujeto de License Provisioning. Después formalizar el contrato técnico ExecutionGrant y su envelope de transporte; solo entonces implementar Composition Root, pipeline y verificador Runtime.

Esta entrega es diseño solamente. No modifica código ni consumidores, no cambia certificaciones y no incluye commits ni pushes.
