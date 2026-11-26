# SYSTEM CORE RUNTIME IMPLEMENTATION REPORT

Fecha: 2026-11-02  
Fase: 3C — Runtime Implementation

## 1. Cambios realizados

Se preparó ExecutionGrant v1 con issuer, audience y payload_binding opcionales para preservar compatibilidad de contrato. ExecutionGrantIssuer emite issuer=system_core, una copia JSON de payload como payload_binding y audiencia solo cuando recibe runtimeAudience explícita. No se inventa identidad ni audiencia predeterminada.

Se añadió packages/system-runtime/src/system_runtime/grant_verifier.py con GrantVerifier y GrantVerificationResult. El verifier falla cerrado si faltan grant/request, versión, ALLOW, issuer permitido, audiencia, fechas válidas, referencias ligadas o payload coincidente.

Se añadió GrantExecutionRuntime, que ejecuta un callback inyectado solo después de verificación válida y registra tanto rechazos como resultados mediante un recorder requerido. No existe un handler predeterminado ni éxito sintético.

CoreRuntime.ejecutar ahora delega en GrantExecutionRuntime. La trayectoria anterior se conserva como ejecutar_legacy, y AuthorizationRuntime se marcó legacy sin eliminar su código.

RuntimeRequest en Python, TypeScript y JSON Schema puede transportar execution_grant y referencias opcionales de organización/workspace. BridgeRequest y los transportes HTTP de desarrollo/producción preservan el grant y los metadatos como campos opacos. No aplican reglas a consumer_type, capability ni verticales.

bridge_server.py dejó de incluir el predicado Business. Como no tiene un Runtime executor conectado, devuelve unavailable en vez de afirmar ejecución exitosa.

## 2. Archivos modificados o creados

- packages/contracts/src/foundation/execution/ExecutionGrant.ts
- packages/execution-orchestration/src/ExecutionGrantIssuer.ts
- packages/system-runtime/src/system_runtime/grant_verifier.py
- packages/system-runtime/src/system_runtime/integration/granted_execution.py
- packages/system-runtime/src/system_runtime/integration/__init__.py
- packages/system-runtime/src/system_runtime/__init__.py
- packages/system-runtime/src/system_runtime/authorization/runtime.py
- packages/system-runtime/src/system_runtime/integration/runtime.py
- packages/system-runtime/src/system_runtime/integration/contract.py
- packages/runtime-contracts/typescript/models.ts
- packages/runtime-contracts/python/models.py
- packages/runtime-contracts/schemas/runtime-request.schema.json
- packages/runtime-bridge/src/bridge/contract.py
- packages/runtime-bridge/src/models/bridge_request.py
- packages/runtime-bridge/src/transports/http.py
- packages/runtime-bridge/src/transports/production_http.py
- bridge_server.py

## 3. Nuevos contratos y verificación

GrantVerificationResult contiene valid y reason. GrantVerifier comprueba:

- grant presente y estructura requerida;
- version=1 y decision=ALLOW;
- issuer en una lista de confianza configurada explícitamente;
- audience igual a la configurada para ese Runtime;
- issued_at/expires_at válidos y grant vigente;
- coincidencia de request_id, consumer, identity, organization, workspace, capability y action;
- igualdad del snapshot payload_binding con el payload recibido.

Runtime no evalúa membresías, roles, licencias, entitlements ni permisos de capability. Los valores de capability/action se comparan como binding opaco.

## 4. Estado de AuthorizationRuntime

AuthorizationRuntime y su trayectoria antigua siguen en el paquete para migración, como pidió la fase. El método quedó bajo ejecutar_legacy. El método principal CoreRuntime.ejecutar requiere GrantExecutionRuntime y delega en el camino verifier → executor.

## 5. Validaciones realizadas

- Typecheck de packages/contracts: pasó.
- Typecheck de packages/execution-orchestration: pasó.
- Typecheck de runtime-contracts TypeScript: pasó con --ignoreConfig para impedir que tsc cargara el tsconfig raíz al recibir el archivo explícito.
- Parseo sintáctico e imports Python de Runtime, contratos y transportes: pasaron en 11 archivos.
- JSON Schema de RuntimeRequest: parse válido.
- Revisión estática de imports: no se observó ciclo en la ruta revisada.
- No se ejecutaron tests ni E2E.

## 6. Límites y bloqueos restantes

Esta es una verificación estructural v1, no autenticación criptográfica. issuer es texto y payload_binding es una copia JSON sin firma. Detecta discrepancias entre claims y request, pero alguien que pueda modificar ambos puede falsificarlos. No se implementaron firma, JWT ni claves, tal como se restringió. Por tanto, no debe considerarse autorización segura de producción ni prueba criptográfica de origen Core.

La audiencia debe configurarse explícitamente, igual en ExecutionGrantIssuer y GrantVerifier; si falta, el grant no pasa verificación. Los grants previos sin audience o payload_binding se rechazan.

Falta conectar un executor de Runtime real y componer el issuer TypeScript, el Runtime y Bridge en un host operativo. bridge_server.py devuelve unavailable hasta esa conexión. No se hizo una llamada E2E.

El camino legacy aún es invocable explícitamente mediante ejecutar_legacy; su retiro requiere una migración posterior. No se modificaron Legal, Medical, One, Business, System AI ni certificaciones. No hubo commits ni pushes.
