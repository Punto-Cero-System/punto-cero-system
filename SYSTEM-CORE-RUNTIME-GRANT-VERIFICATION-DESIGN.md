# Diseño de verificación de ExecutionGrant en Runtime

Fecha: 2026-11-02  
Estado: auditoría y diseño; sin implementación

## 1. Propósito y alcance

Este documento define el límite propuesto entre System Core y Runtime:

- System Core resuelve el contexto, aplica su AuthorizationEngine y emite el grant después de ALLOW.
- ExecutionGrant representa esa decisión para una solicitud concreta.
- Runtime comprueba el grant de forma mecánica y ejecuta únicamente si pasa las validaciones requeridas.
- Runtime Bridge transporta el request y el grant sin interpretar sus claims.

La tarea se limitó a leer contratos, módulos e imports. No se modificó código, verticales, System AI ni certificaciones. No se ejecutaron tests, typecheck ni E2E. Las verificaciones de dependencias y ciclos fueron estáticas.

## 2. Hallazgos de auditoría

### 2.1 ExecutionGrant y emisión en Core

El contrato actual en packages/contracts/src/foundation/execution/ExecutionGrant.ts incluye grant_id, request_id, identity_reference, organization_reference, workspace_reference, consumer_reference, capability_reference, action, license_reference, entitlement_reference, referencias de membresías y asignación de consumidor, policy_reference, decision=ALLOW, issued_by=system_core, issued_at, expires_at y version='1'.

No incluye payload_reference, audience, key_id, signature ni payload_binding. Por ello sus campos describen una decisión, pero no prueban que el grant provenga del Core ni que el payload transportado sea el que el Core evaluó.

packages/execution-orchestration/src/ExecutionGrantIssuer.ts verifica que la decisión Core sea allowed y crea un DTO sin firma. El grant_id se deriva de request_id. CoreExecutionPipeline produce el grant, pero no lo envía a Runtime ni a Bridge. El pipeline declara que el authenticated_subject debe venir de un System Entry; el repositorio aún no tiene ese entry point productivo.

### 2.2 AuthorizationRuntime y trayectoria Python

packages/system-runtime/src/system_runtime/authorization/runtime.py implementa AuthorizationRuntime.autorizar y definir_regla. Las reglas mapean acciones a AUTHORIZED, DENIED o INDETERMINATE. En packages/system-runtime/src/system_runtime/integration/runtime.py, CoreRuntime instancia AuthorizationRuntime por defecto, expone definir_regla y ejecuta una trayectoria que además resuelve ConsumerRegistry, IdentityRuntime, ContextRuntime y CapabilityRegistry.

Esa trayectoria no es GrantVerifier: toma decisiones propias y hace resoluciones de gobierno dentro de Runtime. Según la arquitectura aprobada, estas responsabilidades no deben formar parte del camino protegido por ExecutionGrant. El flujo revisado finaliza al resolver capability; no se observó un handler que ejecute una operación.

### 2.3 RuntimeRequest y BridgeRequest

RuntimeRequest Python, TypeScript y JSON Schema requiere request_id, consumer_id/type, identity_reference, capability_reference, action, payload, timestamp y contract_version. No lleva ExecutionGrant y no contiene organization_reference ni workspace_reference. RuntimeRequest no tiene aún binding explícito para demostrar que el payload coincide con el que Core autorizó.

BridgeRequest del paquete runtime-bridge contiene contract_version, request_id, execution_reference y payload; tampoco incluye ExecutionGrant. Los modelos Pydantic declaran algunos campos opcionales de passthrough, pero los handlers HTTP revisados construyen BridgeRequest desde un subconjunto de campos y no preservan los campos de passthrough. BridgeResponse usa execution_reference, mientras RuntimeResponse usa execution_id; no se observó un mapeo explícito entre ambos.

El contrato de RuntimeExecution asigna SUCCESS por defecto en Python. La integración futura debe evitar que ese valor predeterminado se interprete como prueba de que un handler realmente ejecutó la operación.

### 2.4 Neutralidad de Bridge y lógica Business

La implementación del paquete packages/runtime-bridge recibe un handler genérico por inyección y no evalúa permisos ni reglas verticales. Su responsabilidad contractual puede mantenerse como transporte opaco.

El archivo bridge_server.py de la raíz es una implementación distinta del paquete: comprueba consumer_type == business y que capability_reference contenga business., y deriva success de esa condición. No invoca System Runtime ni valida un grant. Ese servidor no cumple la neutralidad aprobada y no debe representar el camino de ejecución protegido. No se modificó en esta auditoría.

### 2.5 Dependencias, imports y ciclos

La revisión estática encontró estas direcciones principales:

- packages/contracts contiene los tipos Foundation y no importa execution-orchestration, system-runtime ni runtime-bridge.
- packages/execution-orchestration importa contratos Foundation y AuthorizationEngine de consumer-registry. No se encontró una importación inversa desde contracts hacia orchestration ni un ciclo directo en los archivos revisados.
- system-runtime importa sus contratos y módulos Python internos; integration/runtime.py compone Identity, Context, Authorization, Consumer Registry y Capability. No se observó un ciclo directo entre los módulos revisados.
- runtime-bridge depende de sus contratos de transporte y, en el modelo Pydantic, de Pydantic. No importa System Runtime ni ExecutionGrant de TypeScript.
- runtime-contracts mantiene definiciones separadas en Python, TypeScript y JSON Schema. La compatibilidad entre ellas depende de conservar paridad del contrato; no se encontró un manifiesto de paquete para automatizar esa relación en los directorios Python revisados.

Esta revisión fue manual/estática mediante imports y referencias. No se ejecutó un detector automatizado de ciclos ni resolución de dependencias. Un grant compartido entre TypeScript y Python debe cruzar mediante un esquema serializado neutral, no mediante imports entre paquetes de lenguajes distintos.

## 3. Contrato propuesto: ExecutionGrant verificable

Se recomienda evolucionar el contrato como un envelope versionado. El contrato define claims de gobierno y una sección de seguridad futura. Mantener version separado de contract_version: version identifica el esquema del grant; contract_version identifica el protocolo Runtime/Bridge.

| Campo | Propósito y origen | Generador y consumidor | Validación prevista |
|---|---|---|---|
| grant_id | Identificador único de esta emisión | Core lo genera; Runtime y auditoría lo usan | Presente, único en el alcance de replay; no derivarlo solo de request_id |
| request_id | Correlación y binding con la solicitud | Proviene de ExecutionRequest de Core | Coincidencia exacta con RuntimeRequest y BridgeRequest |
| identity_reference | Identidad resuelta por Core | Core lo emite; Runtime solo compara | Coincidencia exacta; no resolver identidad en Runtime |
| organization_reference | Organización resuelta por Core | Core lo emite; Runtime solo compara | Coincidencia exacta; no consultar pertenencia |
| workspace_reference | Workspace resuelto por Core | Core lo emite; Runtime solo compara | Coincidencia exacta; no resolver workspace en Runtime |
| consumer_reference | Consumer registrado y asignado por Core | Core lo emite; Runtime recibe/transporta | Coincidencia con el consumer de RuntimeRequest |
| capability_reference | Capability evaluada por Core | Core la incluye; Runtime la trata como dato opaco | Comparación de binding; no consultar un capability registry |
| action | Acción evaluada por Core | Core la incluye; Runtime la trata como dato opaco | Coincidencia exacta; no aplicar reglas de acción |
| payload_reference | Referencia opaca e inmutable al snapshot del payload de la solicitud evaluada | Debe originarse en una referencia/snapshot de Core; Runtime solo la recibe | No inventar defaults; resolver el modo de snapshot antes de producción |
| decision | Resultado de AuthorizationEngine | Core emite únicamente ALLOW en un grant ejecutable | Exigir el literal ALLOW; Runtime no calcula ni cambia la decisión |
| issued_by | Identificador declarado del emisor, system_core | Core lo fija; Runtime lo comprueba como claim | La cadena sola no autentica al emisor; requerirá firma y clave confiable |
| issued_at / expires_at | Ventana de validez | Core los genera con reloj controlado | Formato temporal, expires_at > issued_at, vigencia y tolerancia acordada |
| version | Versión del esquema de ExecutionGrant | Equipo de contratos define y Core emite | Rechazar versiones desconocidas; independiente de Runtime API 1.0.0 |
| audience | Runtime/receptor específico autorizado para consumirlo | Core lo selecciona; Runtime compara con su identidad configurada | Igualdad exacta con audience esperado; no aceptar wildcard implícito |
| key_id | Identifica la clave pública confiable para verificar la firma futura | Firmante Core lo establece; Runtime selecciona clave de confianza | Clave registrada y habilitada para issuer/version |
| signature | Prueba futura de integridad y origen sobre los claims canónicos | Solo el signer de Core la produce; Runtime la verifica | Ausente o inválida implica no verificado y no se ejecuta |
| payload_binding | Digest futuro del payload y los campos de request que deben permanecer ligados | Core calcula sobre representación canónica; Runtime recalcula y compara | Deben fijarse algoritmo, canonicalización y campos cubiertos antes de activar |
| license_reference / entitlement_reference | Evidencia de gobierno y trazabilidad de la decisión | Core las incluye; Runtime solo conserva el grant | No reevaluar licencia ni entitlement en Runtime |
| membership / assignment / policy references | Evidencia auditable de las fuentes Core consideradas | Core las incluye según contrato; Runtime solo conserva | No consultar ni revalidar memberships, asignaciones o policy |

### Semántica de payload_reference y payload_binding

ExecutionRequest actualmente lleva payload inline. No se encontró un provider de snapshots de payload. El diseño define payload_reference como referencia estable a la versión exacta de los datos aprobados por Core; no es una URL ni concede permiso de lectura por sí sola. Antes de emitir grants operativos debe seleccionarse cómo se crea y conserva ese snapshot, o revisarse formalmente el requisito si el payload solo se transporta inline.

payload_binding cumple una función distinta: es el digest de la representación canónica que vincula request_id, referencias de identidad/organización/workspace/consumer, capability, action y payload. El formato canónico, algoritmo y perfiles de versión quedan pendientes de decisión de seguridad. No se debe calcular con un JSON stringify implícito que pueda variar entre lenguajes.

La firma futura cubre la versión del grant y todos los claims relevantes, incluido audience, expiración, referencias y payload_binding, excluyendo el propio campo de firma. Issued_by por sí solo es solo una afirmación.

## 4. GrantVerifier en System Runtime

El componente conceptual GrantVerifier se ubicaría dentro de packages/system-runtime, delante del executor y dentro de la trayectoria protegida. Recibiría un RuntimeRequest y su ExecutionGrant, más configuración confiable local del Runtime: audience, versiones admitidas, claves públicas/issuer y política temporal.

### Validaciones mecánicas

1. El grant está presente, tiene estructura completa y usa una versión de esquema admitida.
2. decision es exactamente ALLOW e issued_by declara system_core.
3. audience coincide con el Runtime receptor.
4. issued_at y expires_at son válidos y el grant no está vencido, aún no es válido ni excede los límites temporales configurados.
5. request_id, identity, organization, workspace, consumer, capability y action coinciden entre grant y request cuando esos campos están representados en ambos.
6. payload_reference corresponde a la solicitud/snapshot esperado y payload_binding coincide con el cálculo sobre el request canónico.
7. En el perfil seguro futuro, signature y key_id existen, la firma es válida con una clave confiable del Core y cubre todos los claims vinculados.
8. En el perfil seguro futuro, grant_id/nonce no se ha usado y el grant no está revocado, usando mecanismos cuya autoridad y disponibilidad estén definidas.
9. Ante campo ausente, discrepancia, error de parsing, falta de confianza o servicio de validación requerido no disponible, no se despacha ejecución.

El resultado del verifier debe significar únicamente “grant íntegro, dirigido a este Runtime, vigente y ligado a esta solicitud”. No es una decisión de autorización nueva.

### Exclusiones obligatorias

GrantVerifier no debe consultar ni decidir sobre:

- identidad o estado de usuario;
- pertenencia, membership o roles;
- organización o workspace y sus relaciones;
- licencia, entitlements, cuotas o límites;
- existencia o disponibilidad de capabilities;
- autorización de la acción.

Runtime puede comparar claims con el request recibido para detectar alteraciones; esa comparación no le da autoridad para resolver nuevamente esas entidades o políticas.

### Límite sin criptografía productiva

En esta fase no se implementa firma, JWT, custodia de claves, rotación ni infraestructura externa. Por tanto, issuer y decision en texto no prueban origen. Un modo de validación estructural puede servir para analizar contratos, pero no debe habilitar ejecución protegida ni presentarse como verificación real del Core. El camino debe fallar cerrado hasta que la prueba de origen y trust model estén implementados y configurados.

## 5. Cambio conceptual de AuthorizationRuntime

### Antes: implementación actual

Request  
→ CoreRuntime Python  
→ resolución de consumer, identity y context  
→ AuthorizationRuntime.autorizar  
→ CapabilityRegistry  
→ cierre de trayectoria

AuthorizationRuntime aplica reglas acción→outcome. CoreRuntime lo instancia y ofrece definir_regla. Esta lógica puede producir una segunda decisión distinta de la de TypeScript/Core.

### Después: camino gobernado por grant

Request  
→ System Entry / CoreExecutionPipeline  
→ AuthorizationEngine TypeScript/Core  
→ ExecutionGrant  
→ Runtime GrantVerifier  
→ executor  
→ resultado y auditoría

AuthorizationRuntime.autorizar y definir_regla quedan obsoletos para el camino protegido. También quedan fuera de ese camino las resoluciones Python de identidad, contexto, consumidor y capability: Runtime compara claims del grant con el request y ejecuta, pero no vuelve a resolver gobierno. El código existente no se elimina en esta fase de diseño; debe considerarse legacy/no apto para gobernar ejecución hasta una migración controlada.

## 6. Transporte RuntimeRequest y BridgeRequest

### RuntimeRequest

Debe evolucionar con un campo explícito execution_grant que contenga el envelope versionado. Para que el verifier pueda comprobar el binding, el request debe incluir o transportar sin ambigüedad request_id, consumer_reference/consumer_id, identity_reference, organization_reference, workspace_reference, capability_reference, action, payload y timestamp. Debe definirse una sola regla de mapeo entre consumer_reference y el actual consumer_id. Los campos duplicados deben coincidir con el grant; el request no es fuente de autoridad.

Python, TypeScript y runtime-request.schema.json deben expresar los mismos campos, requerimientos, versiones y reglas de rechazo. RuntimeResponse debe informar estado real de verificación/ejecución, sin presentar una autorización Python como segundo ALLOW. Un grant válido no significa que un handler se ejecutó ni que tuvo éxito.

### BridgeRequest

Debe transportar request_id/execution_reference, el request necesario para Runtime y execution_grant como envelope opaco. Bridge conserva el contenido semántico y devuelve errores de transporte; no lee issuer, audience, decision, capability, firma ni payload_binding. Puede validar tamaño, formato JSON externo y versión de transporte, pero no validar claims ni reserializar de una forma que cambie el contenido firmado.

Los parsers HTTP y production_http deben conservar el campo explícitamente. BridgeResponse y RuntimeResponse requieren mapping versionado de execution_reference/execution_id y de estados; la respuesta no debe transformar un fallo del verifier en éxito ni atribuir ALLOW de política.

El bridge_server.py raíz con lógica Business no debe participar en este camino. La neutralidad se refiere a la biblioteca runtime-bridge después de corregir su passthrough, no al conjunto actual de endpoints.

## 7. Flujo de autoridad propuesto

Request de System Entry  
→ Core valida identidad autenticada y resuelve organización/workspace/membership/license/entitlement/consumer/capability  
→ AuthorizationEngine de Core decide  
→ ante DENY: no emite grant ni llama Runtime  
→ ante ALLOW: Core crea ExecutionGrant con binding de solicitud y datos de gobierno  
→ cliente empaqueta request y grant  
→ Bridge los transporta opacamente  
→ GrantVerifier valida forma, issuer/audience declarados, versión, tiempo y binding; en el perfil seguro también firma, anti-replay y revocación  
→ si válido: executor realiza el trabajo  
→ Runtime registra el resultado real y responde

En ningún paso Runtime resuelve de nuevo Identity, Membership, License, Entitlement o Capability ni convierte el resultado mecánico del verifier en una autorización de política.

## 8. Riesgos y decisiones pendientes

| Riesgo o bloqueo | Efecto | Resolución requerida |
|---|---|---|
| No hay firma ni trust store | issued_by puede falsificarse; no se prueba autoridad Core | Definir signer Core, distribución/rotación de claves y perfil de firma antes de activar dispatch |
| Semántica de payload_reference pendiente | El issuer no tiene una fuente real de snapshot | Elegir provider y retención del snapshot; no generar referencias ficticias |
| Canonicalización entre Python/TypeScript | Digest distinto o binding incompleto | Definir algoritmo, encoding, campos y versión canónica en contrato compartido |
| Replay y revocación no definidos | Grant válido podría reutilizarse o seguir activo después de revocarse | Definir almacenamiento/consumo atómico, fuente de revocación y comportamiento ante indisponibilidad |
| AuthorizationRuntime sigue componiéndose en Python | Doble autoridad permanece alcanzable | Migrar ruta protegida a verifier y cerrar todas las rutas de ejecución sin grant |
| Runtime resuelve identity/context/consumer/capability | Repite hechos de gobierno y puede discrepar con Core | Evitar esas resoluciones en el dispatch gobernado; comparar solo request contra claims |
| Bridge HTTP pierde campos | El grant no llega o se pierde binding | Evolucionar ambos parsers HTTP y probar passthrough semántico |
| Runtime no tiene executor observado | Verificar grant no produciría ejecución real | Definir interfaz neutral de dispatch y estado no-success cuando no hay handler |
| bridge_server.py contiene lógica Business | Política vertical y éxito sintético fuera de Core | Excluirlo del camino gobernado y tratar su neutralización como requisito de integración |
| Contratos separados por lenguaje | Python/TS/JSON pueden divergir | Mantener JSON Schema canónico y validaciones de paridad en la fase de implementación |

## 9. Estado de preparación

| Criterio solicitado | Estado real tras esta tarea |
|---|---|
| Core es autoridad única | Aprobado como arquitectura; no se cumple aún de extremo a extremo porque AuthorizationRuntime sigue activo |
| Runtime preparado para verificar | Diseño definido; no existe GrantVerifier implementado |
| Bridge neutral | Paquete genérico sin decisión de política, pero sus parsers no preservan grant; el servidor raíz no es neutral |
| ExecutionGrant preparado | Diseño propuesto; contrato actual sigue unsigned y no contiene los bindings nuevos |
| Verticales y System AI sin cambios | Confirmado: no se modificaron |
| Certificaciones sin cambios | Confirmado: no se modificaron |
| Commits y pushes | No realizados |

La revisión de imports/dependencias/ciclos fue estática; no se ejecutaron typecheck, tests ni validaciones automáticas.

## 10. Próxima fase

Siguiente fase: **FASE 3C — Runtime Implementation**.

Antes de habilitar ejecución protegida en esa fase se deben cerrar el contrato y el significado de payload_reference/payload_binding, definir la confianza del issuer y audiencia, y disponer de una verificación de origen que no acepte el grant unsigned actual. Después se implementa el verifier en packages/system-runtime, se cambia el camino protegido para no invocar AuthorizationRuntime ni los resolvers de gobierno Python, y se alinea el transporte opaco de RuntimeRequest/BridgeRequest.

Hasta cumplir esos requisitos, un grant ausente, unsigned, estructuralmente inválido o no ligado exactamente a la solicitud debe detener el dispatch.
