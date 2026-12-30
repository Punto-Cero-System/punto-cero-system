# B1-CLOSURE-03 · Cierre operativo del núcleo

## Decisión

**Integración aislada aprobada. No activar staging, login universal público ni producción.** Se completó el ciclo de los seis servicios, incluyendo recuperaciones, rotación, restauración y reversión compatible. Sigue bloqueada la lectura de Governance en Actions. Los avisos de seguridad de las imágenes base requieren resolución antes de promoverlas.

Se conservan por separado las [cuatro ejecuciones, 28 evidencias, 24 denegaciones y diez ventanas previas](https://github.com/Punto-Cero-System/punto-cero-system/blob/5e1b86bdd62f4e25408d18874682f7814a09500e/B1-CLOSURE-02-FINAL-REPORT.md). No se sumaron al nuevo ensayo. Sin cambios en main, datos de verticales, entradas ni titularidad del Workspace Universal. No se inició el Bloque 2.

## Publicación y pruebas

|Repositorio y rama|SHA inicial|Último SHA funcional y cambios|Resultado local y Actions|
|---|---|---|---|
|system · development/runtime-04-chatgpt|5e1b86bdd62f4e25408d18874682f7814a09500e|[001d4727125f46cdc8b6e8493758000ba8df0df9](https://github.com/Punto-Cero-System/punto-cero-system/compare/5e1b86bdd62f4e25408d18874682f7814a09500e...001d4727125f46cdc8b6e8493758000ba8df0df9) · Runtime sin herramientas de compilación. CI comprueba UID y carga la entrada desplegada.|36/36 tareas Turbo sin caché, 254 pruebas. Runtime CI [52851217907](https://github.com/Punto-Cero-System/punto-cero-system/actions/runs/52851217907)|
|system-core · development/core-03-chatgpt|68ef60a156b934571b47b938b4ac53e5e7c84e71|[9bf013b4f8a3a4a86b279a06ee47c6f6ca36d676](https://github.com/Punto-Cero-System/punto-cero-system-core/compare/68ef60a156b934571b47b938b4ac53e5e7c84e71...9bf013b4f8a3a4a86b279a06ee47c6f6ca36d676) · Ed25519, opción GitHub App, versiones fijadas y ensayo Compose reproducible con recuperación y control de registros.|639 pruebas y 28 subpruebas. Core CI [52850999541](https://github.com/Punto-Cero-System/punto-cero-system-core/actions/runs/52850999541)|
|governance · development/governance-10-chatgpt|0bb43294a2f1103816022fb3420bf31278fc84fa|[ce281aed8934cb96fc30b3aaa9f7cc3d45924974](https://github.com/Punto-Cero-System/punto-cero-governance/compare/0bb43294a2f1103816022fb3420bf31278fc84fa...ce281aed8934cb96fc30b3aaa9f7cc3d45924974) · Carga de módulos sin privilegios. Reapertura del ledger solo en pruebas. Imagen con Node y Git local.|44/44. Governance CI [52850895576](https://github.com/Punto-Cero-System/punto-cero-governance/actions/runs/52850895576)|
|one · development/one-03-chatgpt|8858bb89da0f4e1c4f9f0411e9f1b7cf804efbef|[a62f4721de37ead61383382ac862d28bc0f33635](https://github.com/Punto-Cero-System/punto-cero-one/compare/8858bb89da0f4e1c4f9f0411e9f1b7cf804efbef...a62f4721de37ead61383382ac862d28bc0f33635) · Cierre acotado de Uvicorn y actualización de autenticación, TLS, HTTP y MongoDB. Se retiraron herramientas sin uso.|5/5 en la imagen final, pip check y verificación de sesiones [52850945123](https://github.com/Punto-Cero-System/punto-cero-one/actions/runs/52850945123)|
|platform-infrastructure · development/infrastructure-15-chatgpt|0fd683a39015ae9f35da6fb075eb17cafab867d6|[65988410b098085a56811ebadea079474287d54c](https://github.com/Punto-Cero-System/punto-cero-platform-infrastructure/compare/0fd683a39015ae9f35da6fb075eb17cafab867d6...65988410b098085a56811ebadea079474287d54c) · Sonda One autenticada con comprobación MongoDB. Orden de migraciones y composición corregidos.|110/110 y validación de producción [52849533632](https://github.com/Punto-Cero-System/punto-cero-platform-infrastructure/actions/runs/52849533632)|
|ai · development/system-ai-11-chatgpt|667e609a693a4d50a39d1de06092c41abcf3a897|[Sin cambios](https://github.com/Punto-Cero-System/punto-cero-system-ai/commit/667e609a693a4d50a39d1de06092c41abcf3a897)|250 aprobadas con PostgreSQL local. Dos omitidas, proveedor y staging externos. CI anterior [52812383976](https://github.com/Punto-Cero-System/punto-cero-system-ai/actions/runs/52812383976)|
|medical · development/medical-03-chatgpt|544d606603bf074dc2f5d447bc49691fd91599e5|[Sin cambios](https://github.com/Punto-Cero-System/punto-cero-medical/commit/544d606603bf074dc2f5d447bc49691fd91599e5)|32 del adaptador. CI anterior [52652793875](https://github.com/Punto-Cero-System/punto-cero-medical/actions/runs/52652793875)|
|legal · development/legal-04-chatgpt|94499df38e4510d722d75d7dd0a09928a44a5f33|[Sin cambios](https://github.com/Punto-Cero-System/punto-cero-legal/commit/94499df38e4510d722d75d7dd0a09928a44a5f33)|7 de WorkspaceAssistant. CI anterior [52652546005](https://github.com/Punto-Cero-System/punto-cero-legal/actions/runs/52652546005)|
|business · development/business-03-chatgpt|56eb2cc0957b2d6408f199dd21626ec549c4fe48|[Sin cambios](https://github.com/Punto-Cero-System/punto-cero-business/commit/56eb2cc0957b2d6408f199dd21626ec549c4fe48)|Typecheck y 44 de integración. CI anterior [52653011979](https://github.com/Punto-Cero-System/punto-cero-business/actions/runs/52653011979)|

Los enlaces de comparación identifican los commits y archivos. El SHA de System corresponde al código anterior a este informe. La publicación del informe genera su propio SHA. El primer trabajo de contenedor [52850892011](https://github.com/Punto-Cero-System/punto-cero-system/actions/runs/52850892011) comprobaba una ruta antigua. Se corrigió en 001d472 y se añadió la carga del módulo.

Identidad canónica [52850999649](https://github.com/Punto-Cero-System/punto-cero-system-core/actions/runs/52850999649) aprobada. Federación [52850999616](https://github.com/Punto-Cero-System/punto-cero-system-core/actions/runs/52850999616) · perfil base aprobado. El perfil universal falló en la comprobación previa de acceso. La API de nombres de secretos respondió HTTP 403. La comprobación en el propio job demostró que no recibió GOVERNANCE_READ_TOKEN ni la pareja completa de App. No revela el valor ni permite afirmar si el secreto existe en otro ámbito. No se omitió la validación institucional.

## Despliegue reproducible

En un host Linux efímero con Docker Compose, OpenSSL, Git, Node y el entorno Python de federación, ejecutar desde Core 9bf013b el comando siguiente. Usar checkouts en external/ según las cuatro revisiones de [compose_recovery.sh](https://github.com/Punto-Cero-System/punto-cero-system-core/blob/9bf013b4f8a3a4a86b279a06ee47c6f6ca36d676/core/runtime_bridge/tests/federated_identity/compose_recovery.sh), con historial de One que incluya 8858bb8. El pin de Runtime 09092ae contiene el código de servicio probado. 001d472 solo actualiza CI. Reservar una red sin colisión con 172.29.94.0/24.

```bash
bash core/runtime_bridge/tests/federated_identity/compose_recovery.sh
```

El ensayo se ejecutó por etapas durante las correcciones. Se usó la CA del entorno como secreto de build para pip y pnpm. En hosts que requieren esa CA hay que precargar las imágenes con ese montaje y usar BUILD_STACK=0. El orquestador conserva volúmenes. No usar sus fixtures, imágenes etiquetadas para pruebas ni sus claves en staging.

Se aplicaron los tres archivos de Infrastructure y una sobrecapa aislada con bases nuevas. Sin puertos publicados. One autenticó un miembro por HTTPS y su cliente interno firmó el despacho real por Runtime. Core consultó las autoridades persistentes y el servicio mTLS de Governance. La identidad y custodia institucionales fueron de ensayo, con ledger Git y revisión persistente. El módulo oficial de producción no se simuló dentro de su imagen. Se comprobó readiness de Governance desde Core y mediante decisiones. Compose por sí solo verifica que el proceso de Governance esté iniciado.

## Registro de operaciones

Cohorte principal con MongoDB autenticado y TLS. Cada fila positiva representa HTTP 200 recibido por One, una admisión, una ejecución en estado EVIDENCED y siete identificadores de evidencia comparados en orden con PostgreSQL. Las respuestas 503 de las interrupciones no generaron admisión.

|Etapa|Solicitud|Admisión|Ejecución|
|---|---|---|---|
|Arranque|fe53576b96f74bab834ac56616c0e772|609a4a0a-23d8-475b-8338-e4cc7e655d24|15919ce6-6a9b-4a89-a76d-105572e19810|
|Reinicio y rotación|faf6dd24f0fe451cade06c991e72147e|a942f411-b8bb-4ca0-a812-19dbc361d37c|3b420a10-f8cb-4e15-abf4-d514385ea65b|
|Reversión compatible|c48b3eb2c1874cb4b1b42a2faa77d457|4523cf0b-0d25-4f30-81e9-b1b519e506a5|312e1b87-bf42-4c4a-9c18-a0e4128d542a|
|Recuperación de Core|ec8a17f931b64c77bfe84649d751e930|78fbbcf5-026a-402e-aa13-03181d4f7679|340d5bbd-af76-4148-b8d6-2c6f92c4757e|
|Recuperación de Governance|da42ca9becfb48a7abed489482ea71b1|3e3d5395-39b6-48fd-926c-784055d60ff0|2d604d25-d86f-458f-b8b0-2efe041bdbaf|
|Actualización de dependencias|3cb08bfe3d4e44c98012e9df4d819c2c|964603d4-1e89-466e-b1e4-39f020984cce|bb3f21f7-66a5-4c2f-aaf9-b4228257cf57|
|Imágenes finales|1be2ec59cdb94826acf4aacb82fa001e|45ea595e-ea77-4e1f-ba12-0f020d74440c|27c9ca02-64e5-441c-ab26-916d05b91673|
|Reinicio final|4b9cbd83639c4e2db74d6b4b27416e73|9db56275-556a-489b-9759-95fea9f57dca|926ae2a6-404e-4ff5-b41f-ddfe5159e2a6|
|Core recuperado|0dff5f5e28df40c29ffaf99dc007bb30|4129b7ba-9d8f-4dd2-9c70-746819965cdb|dd2401c9-dec5-4155-9997-2b3ef1f94ee7|
|Governance recuperado|36570bec313e41aaac275f8098354bd1|d3f75311-ecfb-4a27-ae30-adb9065d1d52|1e259295-6f21-49eb-a7ac-e20f639d0c83|

- Se interrumpió Core y luego Governance. En la repetición con imágenes finales 089de3532d67424e8d9cd9785a31e6c2 y bfc94f5c774d48c09da261a72dd9f8b3 devolvieron 503. El rechazo fue seguido por una nueva solicitud independiente.
- En la primera cohorte separada, la imagen histórica de One 9b8e8f27881e agotó su tiempo de respuesta. La solicitud 73e77f43fbdb4fefa754690f0ac9483b tenía ejecución ed9261ac-21ff-411a-96e3-5bf80d21115b persistida. Se investigó sin repetirla. Excluir esa imagen del rollback.
- La reversión de One 0230a3c91299 a 47b7f1ef7637 sí conservó sesiones y hash, y permitió un nuevo despacho. Es una prueba de compatibilidad anterior a los últimos parches. No se recomienda promover esas versiones ni se acredita una reversión de esquema o de las seis imágenes a la vez.
- La rotación con los procesos detenidos produjo 401 con el verificador anterior y 200 con el nuevo. Una sesión vigente sobrevivió y la revocada siguió rechazada en origen y restauración. No se modificaron plazos de expiración.
- PostgreSQL 17 se restauró mediante pg_dump y pg_restore en bases nuevas. El SHA-256 de filas JSON ordenadas de evidencias, ejecuciones, admisiones, usos de prueba y nonces coincidió tras el último restore en final03. Valor c90fccf05aea2152e05bb24bf90403986504cb74c680ee0e397a2484fa20d229. Se recuperaron 10 ejecuciones y 70 evidencias en la cohorte principal, cuatro ejecuciones con las imágenes finales.
- MongoDB 7 se restauró independientemente mediante mongodump y mongorestore con TLS, primero a restored03 y después a independent03. Coincidieron los documentos EJSON ordenados de 40 colecciones. Se usaron bases separadas en la misma instancia de ensayo. Falta certificar recuperación en otra zona de infraestructura.
- Se detuvieron y reiniciaron los seis servicios, conservando los volúmenes. Tras el último ciclo los seis finalizaron con código 0. Las operaciones nuevas usaron el cliente de One desde el contenedor, sin invocar directamente el cliente interno de Core. No se afirma ejecución exactamente una vez de efectos externos.

## Seguridad y límites

La carga inicial expuso permisos insuficientes de lectura de Governance y ausencia de cryptography en Core. Se corrigieron ambas imágenes. Las sondas verdes por sí solas no detectaron la dependencia ausente. Se comprobaron los cinco canales de Core a PostgreSQL con TLS 1.3 y AES-256-GCM, mTLS entre Runtime y Core y entre Core y Governance, y HTTPS con verificador entre servicios y One. Se mantuvieron separados el certificado de sonda y el de Runtime. Las credenciales de base, la clave de firma y los PEM se montaron en solo lectura. Los cuatro procesos de aplicación se ejecutaron sin privilegios. La comparación de registros con las contraseñas montadas, verificadores y sesiones de ensayo no encontró coincidencias. Gitleaks revisó cambios preparados. No se certifican secretos de terceros.

Trivy 0.77.0 con base del 30 de diciembre de 2026. Los recuentos son hallazgos por paquete y versión, pueden repetirse entre imágenes y no prueban explotabilidad. Se contrastaron también versiones Python con avisos de PyPI. Los ID locales abreviados no son referencias para un registro productivo.

|Servicio|ID local|Críticos|Altos|Cobertura y acción|
|---|---|---:|---:|---|
|Runtime|dcb39bf166f6|0|0|Paquetes Node detectados. Se excluyeron npm, pnpm y esbuild de la imagen final.|
|Governance|c7ff5af77d1c|N/D|N/D|Sin inventario reconocido en scratch. Se retiró BusyBox. Verificar procedencia y SBOM de Git, Node y bibliotecas antes de promover.|
|Core|011123ccb57e|0|54|Debian sin versión corregida indicada. Ningún alto o crítico en paquetes Python detectados.|
|One|8475940a10d2|0|54|Mismo límite Debian. Se retiraron s5cmd, herramientas de instalación y dependencias de firma no utilizadas.|
|postgres:17|4b444e65387d|2|115|libxml2 CVE-2026-6653 y gosu CVE-2025-68121.|
|mongo:7|732ab660a08d|1|88|gosu CVE-2025-68121 y avisos de herramientas incluidas.|

Los contenedores de datos son recursos de ensayo. No promoverlos. Infrastructure y Seguridad deben obtener imágenes mantenidas con correcciones o servicios gestionados autorizados, analizar los digest exactos con SBOM de componentes nativos y repetir restauración y aislamiento. No se concedieron excepciones. El análisis de paquetes de scratch no cubre todos los binarios.

## Criterios conservados

|Fase|Criterios íntegros|Dictamen|
|---|---|---|
|38|8/8 · 100 %|PASS aislado. Propiedad y contratos, proveedores, ruta sin simulación productiva, seis controles, Workspace, negativas, indisponibilidad y evidencia. Se conserva el alcance aislado de B1-CLOSURE-02.|
|39|11/12 · 91,7 %|PARTIAL. Migraciones, aislamiento, privilegios, TLS, persistencia, revocación, nonces, recuperación transaccional, concurrencia, rechazo ante fallos y evidencia. Pendiente 8, custodia de secretos oficiales.|
|40|10/11 · 90,9 %|PARTIAL. Imágenes, Compose, variables, montajes, red, sondas, arranque y cierre, recuperación, recorrido y procedimientos. Se añaden 7 y 8. Pendiente 10, CI universal.|
|41|9/10 · 90 %|PARTIAL. Integración institucional aislada, dos o más ejecuciones, correlación, rechazo seguro, recuperación, arranque, regresiones internas, contratos y publicación. Se acredita 7 para las regresiones internas del núcleo. El perfil remoto bloqueado se contabiliza en 10. Las dos pruebas externas de AI quedan fuera de la ruta crítica.|

## Activación y responsabilidades

1. Administración de Core y Governance debe elegir un secreto GOVERNANCE_READ_TOKEN con Contents de solo lectura limitado al repositorio privado de Governance, o instalar una GitHub App restringida al mismo repositorio con Contents read. En Core configurar la variable GOVERNANCE_APP_ID y el secreto GOVERNANCE_APP_PRIVATE_KEY. El workflow genera un token de instalación limitado al checkout. Repetir ambos perfiles del workflow federated-identity.yml en 9bf013b y exigir éxito. No ampliar la visibilidad del repositorio.
2. Governance debe aportar el mandato, la custodia, la revisión autorizada y el módulo institucional aprobado. No trasladar el ledger de ensayo.
3. Infrastructure debe completar la matriz siguiente, revisar las imágenes y validar la configuración con scripts/verify-private-compose.mjs. Seguir [PRIVATE-STAGING.md](https://github.com/Punto-Cero-System/punto-cero-platform-infrastructure/blob/65988410b098085a56811ebadea079474287d54c/infrastructure/docker/PRIVATE-STAGING.md). Guardar respaldos cifrados y el manifiesto anterior. Restaurar en destinos nuevos, comparar huellas y revocaciones y bloquear escrituras si el efecto es incierto. Para revertir, recuperar los digest compatibles, esperar salud, verificar una sesión revocada y una vigente y enviar una operación nueva. Reconciliar cada resultado indeterminado con el dominio propietario antes de cualquier reintento.
4. No se verificaron cuentas de Render, Vercel o DNS. Las referencias son de configuración. Ninguna implica disponibilidad externa.

|Responsable y recurso|Variable o archivo, formato y ubicación|Acción y aceptación|Dependencia|
|---|---|---|---|
|Governance / custodia|GOVERNANCE_STATE_SOURCE, volumen privado con ledger.git bare y resolutions.jsonl. GOVERNANCE_CHECKPOINT, SHA Git de 40 caracteres|Validar mandato, autoridad, custodio, propiedad, quórum, alcance y revisión. Consultar decisión vigente y comprobar rechazo tras revocarla.|Fuente institucional aprobada y copia verificable|
|Governance / integración|GOVERNANCE_PORTS_SOURCE/provider.mjs, módulo ESM autocontenido de solo lectura. GOVERNANCE_PROVIDER_SHA256, 64 caracteres hexadecimales|Aprobar el paquete connect con contrato institutional-ports/v1, entorno official, runtime, core, authority, evidence, controlPlane, custody, context y ready. Rechazar hash distinto y mandato inválido.|Identidades oficiales y acceso a fuentes de evidencia|
|Governance / PKI|GOVERNANCE_TLS_SOURCE con server.crt, server.key, clients.crt PEM y core.sha256 en formato SHA-256 de certificado con separadores|Confirmar nombre TLS governance y pin exacto del cliente. Rechazar emisor ajeno.|CA privada y rotación coordinada|
|Core / PKI|CORE_GOVERNANCE_TLS_SOURCE con ca.crt, client.crt, client.key y runtime.crt. CORE_PROBE_TLS_SOURCE con ca.crt, client.crt y client.key. Solo lectura.|Comprobar cliente Runtime distinto de sonda. Verificar que la sonda solo alcance salud.|Certificados vigentes|
|Infrastructure / operaciones|RUNTIME_IMAGE, CORE_BRIDGE_IMAGE, ONE_IMAGE, GOVERNANCE_IMAGE por digest. PUNTO_CERO_STAGING_SUBNET en CIDR privado. SERVICE_IDENTITY, CORE_BRIDGE_SERVICE_IDENTITY, TRUST_DOMAIN, CERTIFICATE_REFERENCE y SECRET_REFERENCE desde configuración autorizada|Asignar servidores, redes privadas y gestor de secretos. Ejecutar validación previa, arranque, caída, recuperación y rollback. No publicar endpoints internos.|Cuenta y red autorizadas|
|Infrastructure / TLS|RUNTIME_TLS_SOURCE, CORE_BRIDGE_TLS_SOURCE y ONE_TLS_SOURCE, carpetas PEM de solo lectura. CORE_BRIDGE_ENDPOINT HTTPS, RUNTIME_CORE_SERVER_NAME, RUNTIME_CORE_CA_FILE y RUNTIME_CORE_CLIENT_CERT_FILE y RUNTIME_CORE_CLIENT_KEY_FILE según Compose|Confirmar SAN, cadena y expiración de cada servicio y rechazo de certificado ajeno. Seleccionar core.runtime_bridge.production_bindings:bindings en CORE_PRODUCTION_BINDINGS_FACTORY.|PKI y DNS privados|
|Core / DBA PostgreSQL|CORE_DATABASE_CONFIGURATION_SOURCE en /run/core-db. Archivos identity, admission, evidence, consumer_proof y operation_policy con DSN libpq verify-full y sslrootcert montado|Instalar migraciones de identidad, autoridades, evidencias, pruebas y admisiones. Aplicar authority_scope.sql y operation_recovery.sql al final. Validar cinco roles de production_database.py, lectura limitada y solo inserciones previstas.|Base PostgreSQL autorizada y CA|
|System / DBA|RUNTIME_DATABASE_CONFIGURATION_SOURCE/connection, URL PostgreSQL sin parámetros TLS sobreescribibles. CA por NODE_EXTRA_CA_CERTS|Migrar runtime, registros y nonces antes de las claves foráneas de Core. Comprobar firma, replay y recuperación de evidencias.|Mismo registro autorizado de consumidor que Core|
|One / base y seguridad|ONE_CONFIGURATION_SOURCE en /run/one-config con mongo, jwt, admin y consumer.key Ed25519 PEM. ONE_DB_NAME, ONE_ADMIN_EMAIL, ONE_RUNTIME_CONSUMER_CREDENTIAL_REFERENCE y RUNTIME_CONSUMER_PROOF_AUDIENCE|Aprovisionar URI MongoDB TLS con usuario mínimo, clave pública registrada y secretos separados. Verificar login, expiración, logout y restauración de sesiones sin reactivar revocadas.|MongoDB autorizado y registro del consumidor|
|One / verificación|ONE_VERIFIER_SECRET_SOURCE, archivo privado compartido en /run/one-verifier/credential. ONE_SESSION_VERIFIER_ORIGIN HTTPS|Probar readiness autenticada, rechazo de credencial incorrecta y rotación. Comprobar audiencia idéntica en los tres servicios.|PKI y emisor activo|
|Operaciones / continuidad|Almacén de backups cifrado, controles de acceso y política de retención del operador|Restaurar PostgreSQL, MongoDB y registro Git en red aislada. Comparar nonces, admisiones, evidencia y revocaciones antes de conmutar.|Backup íntegro y responsables de cada dominio|
|One / Render|render.yaml, servicio punto-cero-one-api, variables administradas y volumen /var/data|Obtener lectura del proyecto y validar URL asignada, almacenamiento, /api/health y conectividad privada.|Cuenta Render autorizada|
|One y System / Vercel y DNS|frontend/vercel.json y apps/portal/vercel.json. REACT_APP_BACKEND_URL, REACT_APP_AUTH_BACKEND_URL y REACT_APP_WORKSPACE_API como URL HTTPS de proyecto|Confirmar destinos aprobados, resolución, TLS y CORS. No se verificó acceso al panel ni un Runtime público de staging. No se modificaron dominios.|Administración DNS, Vercel y origen de autenticación|

## Dictamen final

- **B1 TECHNICAL CLOSURE — PARTIAL**. Ciclo operativo aislado completado. Faltan la aceptación integral de CI y los controles oficiales indicados.
- **B1 TECHNICAL INTEGRATION — PASS** en aislamiento. Los resultados del cliente y el almacenamiento coinciden.
- **STAGING TECHNICAL READINESS — NOT READY**. Falta el job universal y la aceptación de las imágenes y los proveedores de destino.
- **STAGING REAL CERTIFICATION — PENDING**.
- **PRODUCTION — NO-GO**.

El propietario puede reproducir hoy el ensayo aislado. Mantener cerrada la admisión pública. No se detectó otro fallo funcional abierto en el recorrido final. La imagen histórica incompatible queda excluida. Una operación irreversible de una vertical requiere su contrato de reconciliación y la confirmación del efecto por el dominio.
