# Transición de autoridad del Runtime

Fecha: 2026-11-02  
Estado: auditoría y diseño; no implementado

## 1. Resumen

La arquitectura aprobada asigna al System Core la única decisión de autorización. Core resuelve identidad, organización, workspace, membresía, licencia, entitlement, consumidor, capability y acción; produce un ExecutionGrant. Runtime verifica mecánicamente ese grant, ejecuta y registra el resultado. Runtime Bridge solo transporta.

La inspección confirma que esta transición todavía no está aplicada. El paquete Python conserva un AuthorizationRuntime que puede decidir según reglas de acción; CoreRuntime lo instancia por defecto y lo incluye en su flujo. El ExecutionGrant actual no está firmado ni incluye los datos suficientes para que Runtime valide su origen y binding. Además, el script bridge_server.py en la raíz tiene una condición específica de Business y devuelve éxito sin invocar el System Runtime. Por ello no se debe describir el sistema actual como de autoridad única ni como E2E completado.

## 2. Auditoría del estado actual

### System Runtime Python

En packages/system-runtime/src/system_runtime/authorization/runtime.py existe AuthorizationRuntime. Su método definir_regla configura un resultado por acción y autorizar evalúa el contexto y las reglas, pudiendo producir AUTHORIZED, DENIED, INVALID o INDETERMINATE. Es una decisión de autorización, no una comprobación de grant.

packages/system-runtime/src/system_runtime/integration/runtime.py crea AuthorizationRuntime por defecto dentro de CoreRuntime y expone la configuración de reglas. CoreRuntime.ejecutar recorre Gateway, ConsumerRegistry, IdentityRuntime, ContextRuntime, AuthorizationRuntime y CapabilityRegistry. El flujo resuelve identidad, contexto, consumidor y capability dentro de Python, y llega a la resolución de capability; no se observó un despacho a un ejecutor de operación en ese flujo.

Para el camino futuro basado en grants, Runtime debe dejar de resolver política y convertirse en un límite de verificación mecánica y ejecución. La transición debe cerrar rutas que ejecuten sin grant válido; no basta con renombrar AuthorizationRuntime.

### ExecutionGrant y Core Pipeline

packages/contracts/src/foundation/execution/ExecutionGrant.ts contiene grant_id, request_id, identity_reference, organization_reference, workspace_reference, consumer_reference, capability_reference, action, license_reference, entitlement_reference, referencias de membership y asignación de consumidor, policy_reference, decisión ALLOW, issued_by, issued_at, expires_at y version.

packages/execution-orchestration emite un DTO de grant después de una decisión ALLOW, pero el grant no tiene firma criptográfica, audience, key identifier, digest del payload ni nonce. El identificador se deriva de request_id. CoreExecutionPipeline devuelve el grant, pero no despacha a Runtime ni a Bridge. Este objeto actual no es todavía verificable por Runtime y no debe tratarse como una autorización firmada.

La version del grant y contract_version de Runtime son conceptos distintos. Deben evolucionar independientemente y quedar definidos explícitamente en los contratos.

### Runtime Contracts

RuntimeRequest, en sus variantes Python y TypeScript, incluye contract_version, request_id, consumer_id/type, identity_reference, capability_reference, action, payload y timestamp. No incluye grant explícito ni todas las referencias de organización y workspace. RuntimeResponse contiene resultado de ejecución y puede incluir datos de autorización; la respuesta no debe convertirse en un segundo dictamen de política.

Los esquemas Python, TypeScript y JSON requieren evolución coordinada y validación de paridad. Se observó que RuntimeExecution puede asignar SUCCESS como estado predeterminado; el contrato de salida deberá evitar que ese default se confunda con evidencia de ejecución exitosa.

### Runtime Bridge

El paquete packages/runtime-bridge tiene contratos genéricos BridgeRequest/BridgeResponse y separación de transporte. BridgeRequest usa contract_version, request_id, execution_reference y payload; no tiene un campo ExecutionGrant explícito. El modelo Pydantic tiene campos de passthrough adicionales, pero los handlers HTTP revisados construyen BridgeRequest con los identificadores y payload y no conservan esos campos.

BridgeResponse expone execution_reference, mientras RuntimeResponse usa execution_id. RuntimeBridgeClient trata la respuesta JSON como RuntimeResponse sin un mapeo explícito. Se necesita alineación versionada de request y respuesta, manteniendo el grant opaco para Bridge.

### Script bridge_server.py de la raíz

El script raíz no equivale al paquete neutral runtime-bridge. Su ruta execute comprueba consumer_type == business y que capability_reference contenga business., y deriva success de esa condición. No invoca packages/system-runtime ni verifica un grant. Si se usa como endpoint del camino de ejecución, la regla vertical y el éxito sintético contradicen los límites aprobados. Debe quedar fuera del camino autorizado hasta ser sustituido por una integración neutral que entregue al Runtime un grant verificable y solicite ejecución real.

## 3. Flujo de autoridad

### Antes: comportamiento encontrado

Runtime request  
→ CoreRuntime / Python  
→ resolución interna de consumer, identity y context  
→ AuthorizationRuntime basado en reglas de acción  
→ CapabilityRegistry  
→ no se observó despacho al ejecutor de una operación

Existe además una ruta legacy en Universal Adapter que crea su propio registry/AuthorizationEngine y puede llamar Bridge directamente. Esa ruta no constituye la integración con CoreExecutionPipeline.

El bridge_server.py raíz aplica una condición específica de Business y produce respuesta sin System Runtime; no constituye ejecución gobernada por grant.

### Después: objetivo aprobado

User request  
→ System Entry / CoreExecutionPipeline  
→ resolución y evaluación de Core  
→ AuthorizationEngine TypeScript (decisión única)  
→ ExecutionGrant firmado y ligado a la solicitud  
→ Runtime Bridge (transporte opaco)  
→ Runtime GrantVerifier / ExecutionValidator  
→ ejecutor de Runtime  
→ resultado y evento de auditoría

## 4. Responsabilidades

| Capa | Puede hacer | No puede hacer |
|---|---|---|
| System Core | Resolver contexto de gobierno; evaluar licencias, entitlements y políticas; decidir; emitir, expirar o revocar grants; auditar la decisión | Delegar la decisión final a Runtime |
| Runtime | Verificar firma, emisor, audiencia, versión, expiración y binding; impedir replay; ejecutar una instrucción autorizada; registrar resultado | Resolver roles, memberships, licencias, entitlements o permisos; emitir o cambiar grants |
| Runtime Bridge | Transportar request, grant opaco y respuesta; controles de transporte y límites estructurales | Interpretar claims, decidir autorización, modificar grant o ejecutar política |
| Verticales | Declarar capacidades y atender su funcionalidad mediante interfaces gobernadas | Crear autoridad global, otorgarse permisos o evitar Core |
| System AI | Observar y asistir mediante interfaces permitidas de Core | Sustituir Identity, AuthorizationEngine o el emisor de grants |

## 5. Límite de verificación en Runtime

El futuro GrantVerifier/ExecutionValidator comprueba exclusivamente propiedades mecánicas y de integridad:

- Firma válida bajo una clave confiable y emisor permitido.
- Audience correspondiente al servicio/runtime receptor.
- Versión de grant soportada y formato completo.
- issued_at/expires_at dentro de la ventana permitida y tolerancia de reloj definida.
- Binding exacto con request_id, consumidor, identidad, organización, workspace, capability, acción y digest del payload.
- grant_id/nonce no utilizado previamente y estado de revocación disponible según un mecanismo definido por Core.
- Fallo cerrado cuando una comprobación no puede completarse.

No consulta roles ni memberships, no evalúa licencias o entitlements y no decide si una capability está permitida. Esas son decisiones de Core. Una verificación exitosa significa únicamente que el grant emitido por Core es íntegro, vigente y corresponde a la solicitud recibida.

## 6. Datos que faltan para un grant verificable

El contrato actual ya enlaza referencias de identidad, organización, workspace, consumer, capability, acción, licencia, entitlement, membresías y asignación de consumidor, junto con decisión y timestamps. Para una verificación efectiva faltan al menos:

- audience explícita.
- Firma y metadatos de verificación, por ejemplo key_id y algoritmo permitido.
- Digest del payload o de la solicitud canónica.
- Nonce o identificador no predecible, y mecanismo compartido de replay.
- Semántica definida de revocación.
- Versión de contrato de grant separada de contract_version de transporte.
- Reglas canónicas de serialización y binding.

No se implementó criptografía ni debe aceptarse el grant DTO actual como si estuviera firmado.

## 7. Transporte neutral

Se recomienda que los contratos RuntimeRequest y BridgeRequest evolucionen para llevar un sobre versionado de ExecutionGrant sin que Bridge interprete su contenido. El payload de negocio y el grant deben preservarse exactamente entre cliente, Bridge y Runtime; la validación de esquema o tamaño del sobre es transporte, no autorización.

El parser HTTP actual debe dejar de descartar campos requeridos por el contrato futuro. RuntimeBridgeClient debe convertir explícitamente la respuesta de Bridge al contrato RuntimeResponse, en lugar de asumir que ambos JSON tienen la misma estructura. La respuesta de Runtime debe reportar el estado de ejecución y, opcionalmente, el resultado mecánico de verificación; no debe emitir un nuevo ALLOW de política.

## 8. Estado de preparación y bloqueos

La autoridad única es una decisión arquitectónica aprobada, no el estado operativo actual. Bloqueos observados:

1. AuthorizationRuntime Python sigue tomando decisiones y está en el flujo CoreRuntime.
2. El grant Core actual es unsigned y carece de audience y binding de payload/replay.
3. RuntimeRequest y BridgeRequest no transportan un grant explícito completo.
4. La ruta HTTP del Bridge pierde campos opcionales.
5. Bridge y Runtime usan nombres/contratos de respuesta distintos sin mapper explícito.
6. No se observó un ejecutor de operación conectado al CoreRuntime revisado.
7. bridge_server.py raíz incluye lógica específica de Business y no ejecuta System Runtime.
8. La ruta legacy del Adapter no está unida al CoreExecutionPipeline.

No se modificó código en esta auditoría. No se ejecutaron tests ni E2E; la validación fue inspección de estructura y contratos.

## 9. Cierre

El diseño objetivo conserva Core como autoridad, Runtime como verificador y ejecutor, y Bridge como transporte neutral. Esa separación no está completada en la implementación actual. La fase de implementación debe comenzar por cerrar el contrato firmado y la confianza/revocación del grant; después puede implementarse el verificador, retirar la autoridad Python del camino, y alinear el transporte y el despacho real.
