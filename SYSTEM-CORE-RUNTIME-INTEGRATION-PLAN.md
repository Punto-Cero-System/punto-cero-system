# Plan de integración de Runtime con ExecutionGrant

Fecha: 2026-11-02  
Estado: plan técnico; no implementado

## 1. Objetivo

Completar el límite de ejecución aprobado:

System Core decide y emite un ExecutionGrant firmado; Runtime comprueba mecánicamente su validez y ejecuta; Runtime Bridge transporta el sobre sin interpretarlo.

Este plan es de auditoría y diseño. No se modificaron archivos fuente ni se ejecutaron pruebas o una ejecución E2E.

## 2. Línea base observada

- CoreExecutionPipeline y ExecutionGrantIssuer existen en packages/execution-orchestration, pero la emisión actual produce un DTO sin firma y el pipeline no despacha a Runtime.
- AuthorizationRuntime Python está integrado en CoreRuntime y puede decidir por reglas de acción.
- RuntimeRequest no lleva un grant explícito y carece de referencias completas de organización/workspace.
- BridgeRequest no tiene campo de grant. Los handlers HTTP inspeccionados no preservan los campos opcionales del modelo.
- RuntimeBridgeClient asume que la respuesta del Bridge corresponde directamente a RuntimeResponse; los contratos difieren en execution_reference frente a execution_id.
- No se encontró un ejecutor de operación conectado al flujo CoreRuntime auditado.
- bridge_server.py raíz decide success mediante una condición de tipo Business/capability y no invoca el System Runtime.

Por lo tanto, la integración no está lista para ser considerada segura ni completa.

## 3. Matriz de cambios previstos

| Paquete o componente | Evolución necesaria | Límite |
|---|---|---|
| packages/contracts | Evolucionar ExecutionGrant a un contrato versionado y verificable: audience, firma, key_id/algoritmo permitido, expiración, digest de request/payload, nonce y referencias de gobierno necesarias | Contrato neutral de Core; no incluir reglas verticales |
| packages/execution-orchestration | Emitir el grant solo después de ALLOW; añadir firma desde una autoridad de Core, identificador único/no predecible, TTL acotado y evento de auditoría; ligar los claims a la solicitud canónica | Única fuente de grants autorizados; no delegar la decisión a Runtime |
| packages/runtime-contracts | Actualizar conjuntamente Python, TypeScript y JSON Schema para transportar un sobre grant explícito y versionado; alinear request/response | Runtime recibe datos verificables; no recibe ni crea una segunda decisión de política |
| packages/system-runtime | Incorporar GrantVerifier/ExecutionValidator y que el dispatch requiera grant válido; cerrar el camino que decide con AuthorizationRuntime y cualquier ejecución sin grant; conectar un ejecutor neutral y registrar resultado | Verificación mecánica y ejecución; no resolver membership, licencia, entitlement ni autorización |
| packages/runtime-bridge | Transportar el request y el grant opaco preservándolos; validar solo forma/tamaño de transporte; alinear la respuesta mediante un mapper explícito | Sin parsear claims, verificar firma ni decidir |
| RuntimeBridgeClient / System Entry | Enrutamiento de una sola entrada de Core: request → pipeline → grant emitido por Core → Bridge; traducir la respuesta explícitamente | No mantener registry o AuthorizationEngine privado ni enviar directamente requests sin grant |
| bridge_server.py raíz | Excluirlo del camino seguro actual; si se conserva como servidor de desarrollo, reemplazar la condición Business y la respuesta sintética antes de usarlo como transporte Runtime | No añadir lógica de consumidor ni presentarlo como System Runtime |

Esta tabla describe cambios futuros y no significa que se hayan aplicado.

## 4. Orden recomendado para FASE 3B

### 1. Cerrar contrato y modelo de confianza

Acordar el formato canónico del grant y el esquema de firma, clave/rotación, issuer, audience, TTL, tolerancia de reloj, revocación y replay. Distinguir grant_version de contract_version de transporte. Definir qué representa exactamente el digest firmado y cómo se canonicaliza el payload.

**Dependencias:** decisiones de seguridad, schemas de contracts y runtime-contracts.  
**Riesgo:** un grant solo con decision=ALLOW o unsigned no demuestra autoridad ni binding y no puede admitirse en ejecución.

### 2. Emitir grants verificables en Core

Conectar la decisión del AuthorizationEngine de Core con un issuer que produzca el envelope firmado solo para una solicitud permitida. Incluir bindings exactos de identity, organization, workspace, consumer, capability, action, license/entitlement y payload digest. Registrar emisión, vencimiento y referencias para auditoría/revocación.

**Dependencias:** providers reales de gobierno y fuente de claves confiable.  
**Riesgo:** los datos in-memory actuales no bastan como autoridad productiva; no describirlos como provisioning real.

### 3. Implementar verificación mecánica en System Runtime

Añadir un GrantVerifier/ExecutionValidator dentro del paquete system-runtime existente. Debe validar firma, issuer, audience, versión, vigencia, binding, replay y revocación, y fallar cerrado. Cambiar el flujo de ejecución para aceptar solo el grant validado.

Retirar AuthorizationRuntime del camino gobernado por grants y eliminar reglas Python o rutas sin grant para ese dispatch. No es suficiente renombrar la clase: no debe quedar una decisión paralela alcanzable desde la ejecución protegida.

**Dependencias:** contrato firmado, trust store y mecanismo de replay/revocación disponibles.  
**Riesgo:** si la verificación depende de información ausente, debe rechazar; no degradar a autorización Python.

### 4. Integrar transporte Bridge y cliente

Añadir transporte explícito del envelope versionado a RuntimeRequest y BridgeRequest. Asegurar que parsers HTTP preserven grant y request sin transformación semántica. Crear un mapeo explícito y versionado entre BridgeResponse y RuntimeResponse, incluyendo errores de transporte diferenciados de errores de ejecución.

**Dependencias:** schemas acordados de los contratos.  
**Riesgo:** pérdida de campos o mapeo implícito puede romper el binding o declarar éxito incorrectamente.

### 5. Conectar ejecución y auditoría

Tras la validación del grant, Runtime debe invocar un handler neutral seleccionado por una referencia permitida en el grant/dispatch, registrar inicio y resultado y devolver un estado veraz. Un grant válido no equivale a ejecución exitosa. Si no hay handler, Runtime debe responder como no ejecutado/fallido, no SUCCESS.

**Dependencias:** interfaz de ejecución y semántica de estados de Runtime.  
**Riesgo:** hoy no se observó un executor conectado en el flujo CoreRuntime auditado.

### 6. Cerrar rutas alternativas

Conectar Universal Adapter solo a una entrada de Core que aplique pipeline y emita grants. Deshabilitar despacho directo al Bridge sin grant y la autorización privada del Adapter como autoridad. Retirar bridge_server.py raíz del camino protegido mientras conserve su regla específica de Business y respuesta sintética.

**Dependencias:** composición del host/System Entry.  
**Riesgo:** aunque el camino nuevo verifique correctamente, una ruta alternativa sin grant sería un bypass.

### 7. Validación antes de certificación

Cuando se implemente, agregar pruebas de contrato y de fallo cerrado entre Python, TypeScript y JSON Schema. Casos mínimos: grant permitido, firma alterada/ausente, issuer/audience incorrectos, versión no soportada, expirado, request o payload alterado, replay, revocación, grant ausente, handler inexistente, respuesta/mapeo erróneo. La evidencia E2E debe correlacionar una decisión Core ALLOW, el grant emitido, verificación Runtime y resultado real del handler.

Esta fase actual no ejecuta dichas pruebas ni cambia certificaciones.

## 5. Riesgos y mitigaciones

| Riesgo | Mitigación de diseño |
|---|---|
| Doble autoridad Core/Python | El camino Runtime protegido acepta grants válidos y no evalúa políticas; retirar reglas Python de ese camino |
| Grant unsigned presentado como permiso | Rechazar grants sin firma verificable hasta disponer del issuer y trust model |
| Replay | Nonce/ID único más almacenamiento atómico de consumo o mecanismo equivalente y definido |
| Revocación inconsistente | Definir autoridad, latencia y comportamiento ante indisponibilidad; fallo cerrado cuando la política requiera comprobarla |
| Bridge altera o descarta claims | Transporte opaco, pruebas de round-trip y hash/binding firmado |
| Respuesta de Bridge confundida con ejecución | Mapear errores y estados explícitamente; success solo después de un executor real |
| Ruta paralela de Adapter o servidor raíz | Una sola entrada de Core; desactivar rutas sin grant y el servidor con regla Business |
| Dependencia de proveedores in-memory | No llamar productivo a un grant hasta que la fuente de identidad, memberships, licencias y entitlements tenga la garantía acordada |
| Incompatibilidad entre versiones | Versiones explícitas independientes para grant y API/transporte; rechazo claro de versiones no soportadas |
| Exposición de datos de identidad | Firmar referencias mínimas; limitar contenido del grant y proteger logs/auditoría |

## 6. Qué queda fuera

En esta tarea no se modificaron código, contratos, Runtime, Bridge, Universal Adapter, verticales, System AI ni certificaciones. No se ejecutaron typecheck, tests, servicios o llamadas HTTP porque el alcance solicitado fue auditoría y revisión de contratos/dependencias. No hubo commits ni pushes.

El estado preexistente del worktree muestra bridge_server.py y los directorios packages/system-runtime, packages/runtime-bridge y packages/runtime-contracts como no rastreados. Se dejaron intactos; ese estado no es resultado de esta tarea.

## 7. Siguiente paso

Siguiente paso propuesto: **FASE 3B — Implementación Runtime Grant Verification**, precedida dentro de esa implementación por cerrar el contrato de grant firmado, la confianza de issuer/audience, y los mecanismos de replay y revocación. El verifier no debe aceptar el ExecutionGrant unsigned actual. Implementar la verificación antes de abrir el dispatch evita introducir un camino que trate la mera presencia de decision=ALLOW como permiso confiable.
