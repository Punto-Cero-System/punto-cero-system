# B1-CLOSURE-02 · Informe de integración y recuperación

## A. Resultado ejecutivo

**Cierre parcial. Integración universal positiva en aislamiento. Activación de staging y producción bloqueadas.**

Se verificaron los nueve encabezados y el [informe anterior](https://github.com/Punto-Cero-System/punto-cero-system/blob/e4519624860639a4b66c617ab0219c1276937ec1/B1-CLOSURE-01-FINAL-REPORT.md). Las cuatro respuestas de One descritas en C atravesaron el adaptador universal real. La prueba mantuvo activos One, Runtime, Core, Governance, PostgreSQL 17 y MongoDB 7. Los certificados, identidades, datos y decisiones fueron efímeros. La ejecución no acredita una aprobación institucional ni una entrada pública. Las dos operaciones privadas del ensayo histórico se verifican por separado y quedan fuera del recuento universal.

## B. Publicación

Los SHA enlazados corresponden a las revisiones evaluadas. El cambio de System es este informe, cuyo commit puede consultarse en su [historial](https://github.com/Punto-Cero-System/punto-cero-system/commits/development/runtime-04-chatgpt/B1-CLOSURE-02-FINAL-REPORT.md). Las aplicaciones de las verticales y la propiedad de sus datos se conservaron.

|Repositorio|Rama|Inicial|Final funcional|Commits posteriores|Actions|
|---|---|---|---|---|---|
|system|development/runtime-04-chatgpt|e4519624860639a4b66c617ab0219c1276937ec1|e4519624860639a4b66c617ab0219c1276937ec1|—|[52795738909](https://github.com/Punto-Cero-System/punto-cero-system/actions/runs/52795738909)|
|system-core|development/core-03-chatgpt|e5ef2bd39435027d9a0ae308a83e292fb7cd24ff|68ef60a156b934571b47b938b4ac53e5e7c84e71|[6a55334](https://github.com/Punto-Cero-System/punto-cero-system-core/commit/6a553342bba6bd27c0737ee32d3d4124e2185b43) [68ef60a](https://github.com/Punto-Cero-System/punto-cero-system-core/commit/68ef60a156b934571b47b938b4ac53e5e7c84e71)|[52814293288](https://github.com/Punto-Cero-System/punto-cero-system-core/actions/runs/52814293288) [52814293305](https://github.com/Punto-Cero-System/punto-cero-system-core/actions/runs/52814293305) [52814293291](https://github.com/Punto-Cero-System/punto-cero-system-core/actions/runs/52814293291)|
|governance|development/governance-10-chatgpt|17102bf5f2a1b59ba54672119e411174a4eb1822|0bb43294a2f1103816022fb3420bf31278fc84fa|[0bb4329](https://github.com/Punto-Cero-System/punto-cero-governance/commit/0bb43294a2f1103816022fb3420bf31278fc84fa)|[52813460935](https://github.com/Punto-Cero-System/punto-cero-governance/actions/runs/52813460935)|
|one|development/one-03-chatgpt|fbc3ddccf7caf3c1bc3399d67a83c11a779c42cc|8858bb89da0f4e1c4f9f0411e9f1b7cf804efbef|[8858bb8](https://github.com/Punto-Cero-System/punto-cero-one/commit/8858bb89da0f4e1c4f9f0411e9f1b7cf804efbef)|[52812927212](https://github.com/Punto-Cero-System/punto-cero-one/actions/runs/52812927212)|
|platform-infrastructure|development/infrastructure-15-chatgpt|c67c1e8d229eb85018788d1e74971cab0bc4c804|0fd683a39015ae9f35da6fb075eb17cafab867d6|[9aead46](https://github.com/Punto-Cero-System/punto-cero-platform-infrastructure/commit/9aead464f82f40047615a0de3bb4e044d4de064d) [0fd683a](https://github.com/Punto-Cero-System/punto-cero-platform-infrastructure/commit/0fd683a39015ae9f35da6fb075eb17cafab867d6)|[52814559154](https://github.com/Punto-Cero-System/punto-cero-platform-infrastructure/actions/runs/52814559154)|
|ai|development/system-ai-11-chatgpt|2044f1712dd1a2bd92d7b5939ff8375b6c4e6560|667e609a693a4d50a39d1de06092c41abcf3a897|[667e609](https://github.com/Punto-Cero-System/punto-cero-system-ai/commit/667e609a693a4d50a39d1de06092c41abcf3a897)|[52812383976](https://github.com/Punto-Cero-System/punto-cero-system-ai/actions/runs/52812383976)|
|legal|development/legal-04-chatgpt|94499df38e4510d722d75d7dd0a09928a44a5f33|94499df38e4510d722d75d7dd0a09928a44a5f33|—|[52652546005](https://github.com/Punto-Cero-System/punto-cero-legal/actions/runs/52652546005)|
|medical|development/medical-03-chatgpt|544d606603bf074dc2f5d447bc49691fd91599e5|544d606603bf074dc2f5d447bc49691fd91599e5|—|[52652793875](https://github.com/Punto-Cero-System/punto-cero-medical/actions/runs/52652793875)|
|business|development/business-03-chatgpt|56eb2cc0957b2d6408f199dd21626ec549c4fe48|56eb2cc0957b2d6408f199dd21626ec549c4fe48|—|[52653011979](https://github.com/Punto-Cero-System/punto-cero-business/actions/runs/52653011979)|

- Core incorporó `core/runtime_bridge/production_bindings.py`, restringió la identidad de sonda en `governed.py` y amplió `tests/federated_identity/{run,execution_integration,execution_signer,universal}.py` y `.github/workflows/federated-identity.yml`.
- Governance incorporó Dockerfile, `governance/institutional-bindings.mjs`, ensayos aislados y validación de tenant en `production-publication.mjs`. El registro reutiliza objetos Git inmutables por SHA. Lee la referencia vigente y vuelve a evaluar las decisiones en cada consulta.
- One permite conservar el identificador de operación en un reintento explícito y genera un nonce nuevo. En `backend/services/runtime_consumer_client.py` la espera de lectura pasó de 10 a 60 segundos para completar las comprobaciones de evidencia. No se añadió reintento automático.
- Infrastructure actualizó `infrastructure/docker/docker-compose.governance.yml`, `PRIVATE-STAGING.md`, `scripts/verify-private-compose.mjs` y la prueba de configuración. AI incorporó una sola huella histórica en `.gitleaksignore`.

## C. Ejecuciones universales

El ensayo inició sesión por HTTPS en One. El cliente del backend verificó el estado nativo en MongoDB y firmó los bytes enviados a Runtime. Runtime comprobó sesión, identidad, consumidor y prueba. Core resolvió política, tenant, membresía, Workspace, capability, licencia y entitlement con aprobación de Governance. Runtime entregó el recibo al adaptador universal, validó las evidencias de Core y devolvió la respuesta a One. Se comprobó que los identificadores de evidencia y ejecución recibidos coincidieran con PostgreSQL. La operación de ensayo es una determinación gobernada sin escritura comercial externa.

Contexto sintético compartido por las cuatro solicitudes. Las dos primeras corresponden a sesiones independientes.

|Campo|Referencia|
|---|---|
|policy|`ci-policy:64cd0d74791b4367852b305a835624bf`|
|approval|`DEC-901`|
|principal|`3589645b7c6344979762094d2c590196`|
|consumer|`punto-cero-one`|
|organization|`3589645b7c6344979762094d2c590196`|
|workspace|`56b8dfd562f5410ca8952db180bb0863`|
|license|`ci-license-f8637e132a6644d18e3446e112e0b9f8`|
|capability|`ci-capability-b7c56ac71318430594a2c3bf8d4f3531`|
|action|`ci.exercise`|
|payload_digest|`2f3833e230d132384de1d78f2dd1806f9241c5a2d29b1af535610c46bcc30fb4`|
|tenant|`tenant-3589645b7c6344979762094d2c590196`|
|capability_version|`1`|
|Entitlement|Fila activa de authority_policy_entitlements identificada por `ci-policy:64cd0d74791b4367852b305a835624bf`, vinculada al tenant, licencia y versión indicados.|
|Revisión Git de prueba|c19efcdf14ebe08fc031bb2bee7d31bf1289df4a|

|Caso|Solicitud|Recibo|Ejecución|Resultado en One|
|---|---|---|---|---|
|Sesión A|165e2e8713c443e2a63e5c594e0c4b1d|c73464e7-74b2-4cb3-bae4-38835524eeec|416c80a2-39f8-42f3-bd6c-42eca3dea9c1|200 executed, 7 evidencias|
|Sesión B|6420faa189d34faf89de8a8e320f6306|2139ef09-5ef2-41df-a047-442031bb7de3|eb0e7a8b-840d-484f-bb5e-0df90b3a1de6|200 executed, 7 evidencias|
|Carrera concurrente|64bcc7d77fe3490db6aca0a61cc99884|a38766d6-43b7-485b-9222-29cc9aae793d|0e5802cb-03c2-4420-a1c8-0bfce27e9ff8|200 executed, 7 evidencias|
|Tras recuperar servicios|547edbc95d4d44f881f875e10efb953e|9cbd48ec-0f98-44ad-8fd3-29f55b00635f|6544ddc5-1613-44ab-9a2f-acdb05d8dfce|200 executed, 7 evidencias|

<details><summary>Referencias persistentes verificadas por solicitud</summary>

**165e2e8713c443e2a63e5c594e0c4b1d**

- `aud-b00fd6077c5c0c5c54d297d5b6fb3e4ea6bd2f731ab653f9b670dc5be3243300`
- `aud-06ca253a1e9bfb8c9d7882025e555c3f18ed35384ecc2cc44d0c226c6fd656ba`
- `aud-1e2d3d0b1ebdb04db9469634e66e76e7a3fe3a11064fbd098ae6900cc959e125`
- `aud-1a401bef14492f17863e5fd909e010fb18c897a2054a0f4b62fa6583e4b8d38a`
- `aud-d5031ff078de211b453efe05446b6baba9e40b578459ae9390f1cc6e1c132f23`
- `aud-0ee6b9e06ceab2d7e68a0f74262f5d07537eaea044ac6e906a12411a3e4f90ab`
- `aud-7a022551d2ec2dafee8799b6d3314f0266401a47958d7a7296782f54ad531332`

**6420faa189d34faf89de8a8e320f6306**

- `aud-8f3674d33f48a40418b12ae1ef78185c2cbc62bbd2a74dc3643e46d696b19b6e`
- `aud-ccee7ba1b1ecf7714f99b2466213c531580376c52237c0f7cf79143516f502eb`
- `aud-bf1703994d0ad9d1cefbeb0f146d4932e102f97517f1675d2e169a1678e46d84`
- `aud-a3a28de34618456c7183d8ff03dd3a9526898daf013d681abc3758d6cdf2e23c`
- `aud-bd1074be9b632a7974d7c73d9d65eca41cbf81a6a3260e065cb85cc13397bfe1`
- `aud-42fa5c8fc8d94af16dd3d0979ec3162e651ebaa617485f70c5698c8a23c6b215`
- `aud-f3d57f2020aa0a0278ebac723d4e22de906d9769785e8eaa486dd38ee6da37c5`

**64bcc7d77fe3490db6aca0a61cc99884**

- `aud-c58f618e8e163f52f1a39a3e82fd61b476db0c917a78c5483566640fe43af5b8`
- `aud-7bfc235d2c2da63d5de3cda953dafeaf55076cd5d5870d0a9f117c018e32cbd4`
- `aud-5be2acb561c2b9b8a98b0c9f71ad5d71fafa5e717ce970f2aa3382ab57c540fc`
- `aud-2d3eaa1e08deae930c9158d5ee68b040e1082aee2cbddf92016870cadf5e4486`
- `aud-4444e12f38459af50db306b7d9f0720d53e9df984708d0cc0f88e84c157beb4f`
- `aud-ea57a3f4267f1178394995a7a85c2cccce91d862b865fb97108591a8aa255548`
- `aud-672c0f7768226f88891a388a33a063bbfb1c2c09f3980a1d69d71f3b8a914694`

**547edbc95d4d44f881f875e10efb953e**

- `aud-e2442587cc06b7d0454750ad473120b75b1210ab277513de405e07bf43baadaf`
- `aud-1a4a9b8b43db8bc266434a5dc212e8a6dd2aea81cd47da8139f8988022fdf677`
- `aud-0a66951aa4fca1560afb4da43cdda16df33269f08eb5647d0040c7a2d6a5cd01`
- `aud-59238899aa8658976ffe62e5c330b9272688e08e9ea0330d33e02a748daa8660`
- `aud-19ef6352f219a71a91e8278a04e83d20b6334ffcf2c50eb143bd9a1984127805`
- `aud-a38da3a115bcf28376ee95efaef0631d3c4d890ef501e2a674fb7456db481aea`
- `aud-ce7ab97f37d5ae880bc0e7b00592e0e98d577aceba762a5383ad1b1e2ecb1a67`

</details>

Cada denegación siguiente comprobó ausencia de admisión por identificador. El 503 indica indisponibilidad o rechazo conservador, sin atribuir permiso al solicitante.

|Condición|Solicitud|HTTP|
|---|---|---|
|consumerRegistry|4f79e9d2370b4806b320552186f866dc|401|
|workspaceAdmission|aff2cb6de3424e5788f243761bb4e195|503|
|capabilityValidation|ba1f885006c6489bbb7b153632c02b15|503|
|licenseValidation|72eba16eadf642579c76a9eb09f7d764|503|
|authorization|74236937376a4df293d9c3cc57f6b3cd|503|
|entitlement|61d36f51c8e847c4942010281f05bef7|503|
|tenant|04086c6168394c53bd3567ea46265292|503|
|signature|f39abf61d1b64efcbccce13e007371b3|401|
|credential|28b84a1207944906a2aa5f4b8c7f8693|401|
|session|63003567379e4ef08d8a43bcec6ea240|401|
|revoked-session|348cb3fe5468411bac2845f701cd20ff|401|
|capability|cc26d73cfab1400d85b61db156c5d346|401|
|issuer-stop|94c18ef1d6584f39bca73f2857bcd9ff|503|
|governance-stop|416cb850e9f946269ad0888a0c031ffe|503|
|postgres-stop|651b055553f94cb8bf337316923e432e|503|
|foreign-org|5af598337ee34f21983d6252d263bcde|503|
|foreign-tenant|c0c92be5b9964c5bb771bdfaee96698a|503|
|foreign-workspace|a7ec186e46704c538cbce4d507430f25|503|
|missing|40aa71ce3676426b80c2a34d81010bfb|503|
|mandate|2f24a47b9b3b44a686f75cc937a26dcd|503|
|tamper|c2d31a8b390a4b398767b3d92969cc11|503|
|offline|7639e5a7b41041d391e3e6f9ef75deae|503|
|revoke|e0b6a65b108c43dc865f49fd844b4229|503|
|core-stop|265bdf8d027c4cbfbab7a909f3a18ce7|503|

Los controles de registro, Workspace, capability, licencia y autorización se probaron cambiando una sola fuente persistente por vez. Para trust se alteró la firma. También se repitieron los sobres originales de las dos sesiones y One recibió rechazo. El ensayo de licencia usó el estado expired. Los fallos de organización y Workspace corresponden a discordancias del contexto institucional y se complementan con las pruebas de consulta privada. Se ejercitó suspensión de política en la ruta universal y revocación irreversible en la regresión privada.

## D. Governance

El servicio exige identidad cliente mTLS, desafío fresco, contrato v1, lectura de evidencia con verificación de bytes, misma revisión, mandato y quórum, alcance exacto, vigencia y ausencia de revocación. Se rechazaron la pérdida del proveedor, mandato ausente, publicación manipulada y revocación. Las pruebas de caducidad, custodia, certificado ajeno y reinicio del servidor fueron independientes. Una comprobación adicional de conexión mTLS local rechazó una respuesta de versión 2 en readiness y resolución.

El proceso aislado utilizó un registro Git real y puertos institucionales sintéticos en `isolated-approval.mjs`. No se distribuyen en la imagen de servicio. La composición del operador exige un proveedor aprobado, el hash de sus bytes y el contrato institutional-ports/v1. Un hash configurado por el operador no demuestra la competencia legal del emisor. No se contó ninguna decisión oficial.

## E. Diez ventanas de interrupción

Todas comenzaron con una nueva solicitud sin efecto previo. Se cerró el socket TLS del manejador en las ventanas 1–6, se cortó la conexión a Governance en 7, se terminó la sesión PostgreSQL del INSERT en 8 y se terminó el proceso Node en 9. Se usó instrumentación exclusiva de la prueba. La tabla deriva de nuevas consultas durables, independientes de los ensayos previos de reconstrucción temporal.

|Ventana|Punto y solicitud|Cliente|Estado persistente|Recuperación, repetición e intervención|Resultado|
|---|---|---|---|---|---|
|1|Entrada a admit · c610c090f2504446b679533a766981e5|503|Sin admisión|0 evidencias. Servicio recuperado. No se repitió el mismo ID sin admisión.|PASS aislado|
|2|Retorno tras commit de admisión · 60bb7c1b50d243c8b9a9d467c54fad86|503|ADMITTED_UNCLAIMED|0 evidencias. Nuevo nonce rechazado. Reconciliar antes de reemitir.|PASS aislado|
|3|Durante ejecución, primera constancia · 590179640d824f83b14f989babe7107a|502|INDETERMINATE|0 evidencias finales. Nuevo nonce rechazado. Exige inspección de dominio.|PASS aislado|
|4|Entrada al registro de evidencia · 23bedc43b5824b4298d3758ba0e60c91|502|INDETERMINATE|0 evidencias finales. Nuevo nonce rechazado. Exige inspección de dominio.|PASS aislado|
|5|Tras commit de evidencia · 273f3f5203db45918bab2c8230c373f5|502|EVIDENCED|7 evidencias. Nuevo nonce rechazado. Consultar el resultado existente.|PASS aislado|
|6|Inicio de la petición de Core · 78c084b4a8114b9b9099f7492a153455|503|Sin admisión|0 evidencias. Servicio recuperado. No se repitió el mismo ID sin admisión.|PASS aislado|
|7|Lectura de respuesta institucional · d140462be41448ae9459996d1bd81531|503|Sin admisión|0 evidencias. Servicio recuperado. No se repitió el mismo ID sin admisión.|PASS aislado|
|8|Backend PostgreSQL antes del INSERT · 3fcc30e026d6473b9c2994ff52b757b9|503|Sin admisión|0 evidencias. Servicio recuperado. No se repitió el mismo ID sin admisión.|PASS aislado|
|9|Caída de Runtime tras admitir · 1b558698b577466b9f4048ac2ab09304|sin respuesta|ADMITTED_UNCLAIMED|0 evidencias. Nuevo nonce rechazado. Reconciliar antes de reemitir.|PASS aislado|
|10|Dos firmas concurrentes, mismo ID y distinto nonce · 64bcc7d77fe3490db6aca0a61cc99884|503 y 200|EVIDENCED|Un recibo y siete evidencias. Un único ganador.|PASS aislado|

Se verificó la unicidad en el alcance definido por organización, Workspace, consumidor, principal y solicitud. Una autorización gastada no habilita otra ejecución. La evidencia observada corresponde al núcleo. No hubo débitos ni modificaciones de datos de Legal, Medical o Business. No se asegura ejecución exactamente una vez en servicios externos.

Para un consumidor con efectos, el contrato de integración debe persistir la misma clave de operación y el digest del contenido junto al efecto local, devolver el resultado ya registrado ante duplicados compatibles y rechazar el cambio de contenido. Debe exponer reconciliación por referencia, comprobar de nuevo sesión y alcance, y bloquear cualquier reintento automático en estado incierto. Solo el propietario del dominio puede compensar. La prueba de carrera acredita el comportamiento del núcleo y no una transacción distribuida de una vertical.

## F. Arranque y recuperación

|Escenarios D|Prueba|Dictamen|
|---|---|---|
|1–3|PostgreSQL nuevo y MongoDB en Docker con base aislada. One con Uvicorn, publicación Node, servidor privado Core y Runtime Node ejecutados simultáneamente como procesos y listener del ensayo. Liveness y readiness reales, dos respuestas 200.|PASS local. No se inició el perfil completo como contenedores.|
|4–7|Suspensión temporal de Governance y One, cierre del listener Core, parada de PostgreSQL. Las cuatro solicitudes resultaron en 503.|PASS local|
|8–10|Terminación forzada de Runtime, proceso nuevo, restablecimiento del emisor, de Governance y de PostgreSQL, nueva respuesta 200. Se recreó el listener de Core para la regresión privada.|PARTIAL. Falta levantar Core nuevamente en el recorrido universal después de su cierre final.|
|11–13|Cierre de listeners, fin de procesos, Uvicorn completó shutdown. Reinicio y restauración con pg_dump y pg_restore en una base distinta. Coincidieron 53 filas ordenadas de solicitud, estado, ejecución y evidencia. Sin contenedores ejecutándose al finalizar.|PASS del ensayo. Las 53 filas incluyen estados de interrupción y regresión privada.|
|14|Se verificaron dos configuraciones de imágenes y montajes mediante Compose y el script previo. No hubo conmutación de versiones con tráfico ni restauración MongoDB.|PARTIAL|

Imágenes locales construidas en esta continuación, identificadas por prefijo del ID local, Core 4f1d5d096c4e, One 47b7f1ef7637 y Governance aca7c6a7a551. Se conservó la imagen Runtime 0dd1caad6d4b por ausencia de cambios funcionales. El ensayo universal usó el Runtime compilado desde el repositorio. Las imágenes declaran usuarios sin privilegios. Para la construcción Python se usó la CA del entorno como secreto efímero de BuildKit. El perfil Compose privado no publica puertos nuevos. Los certificados del ensayo son de corta duración y se reutilizaron entre algunos listeners locales. No se certifica una PKI de staging.

## G. Seguridad

- La prueba estricta utilizó la fábrica de Core, pines de cliente, cinco DSN independientes con verify-full, mTLS en los enlaces privados y HTTPS autenticado de sesión. La identidad de diagnóstico se limita a salud. Se rechazaron permisos ausentes y excesivos. El emisor local usó MongoDB aislado. No se verificó TLS de MongoDB oficial.
- La búsqueda de patrones de bearer, claves privadas y cadenas PostgreSQL con contraseña en la salida federada final no encontró coincidencias. Gitleaks no encontró secretos en los cambios revisados. Esto no acredita rotación ni permisos de secretos externos.
- System AI, [fallo histórico](https://github.com/Punto-Cero-System/punto-cero-system-ai/actions/runs/52653136664). Los logs originales devolvieron 403. La anotación confirmó la salida 1. Se reprodujo Gitleaks 8.21.2 con todas las ramas. Los 23 commits de la rama aislada no mostraron alertas. Entre 43 commits apareció un único curl-auth-header en docs/e2e-ola0-colombia.md, líneas 30–32 del commit d159dd1e. Correspondía a una cabecera de idempotencia de documentación. Clasificación reproducida **falso positivo**. Se exceptuó exclusivamente esa huella histórica. La regla sigue habilitada. La nueva ejecución de Gitleaks y las pruebas de AI pasaron. No se detectó una credencial real que exigiera rotación.
- pnpm audit --prod en System no reportó vulnerabilidades conocidas. No se completó un inventario de vulnerabilidades de todos los paquetes Python, imágenes y servicios de terceros.

## H. Resultados y reproducción

|Entorno y comando|Resultado|
|---|---|
|Core local, PYTHONPATH=core:consumers:. python -m pytest -q core consumers sdk|639 aprobadas y 28 subpruebas. Sin fallos ni omisiones.|
|Core local, test_production_composition.py|7/7.|
|Core local, perfil universal del SHA final, run.py|1 escenario aprobado, cuatro respuestas positivas, 24 denegaciones sin admisión y diez ventanas. Los dos rechazos de replay de sobres positivos se comprobaron aparte.|
|Governance local, node --test governance/*.test.mjs con CORE_PYTHONPATH y GOV08_INFRA|44/44, cero omisiones. Incluye lector Git, mTLS, integridad y revocación.|
|Infrastructure local, node --experimental-strip-types --test tests/*.test.mjs|110/110, cero omisiones. Prueba ampliada de Compose con mutaciones negativas.|
|One local, python -m pytest -q tests/test_runtime_consumer_signer.py|2/2. Dos advertencias de dependencias. CI de One aprobado.|
|System, Legal, Business, Medical|Sin cambio de aplicación. Los workflows anteriores se enlazan en B. Runtime se ejercitó en el ensayo integrado. Las suites independientes de las verticales no se repitieron.|
|AI|CI aprobó Typecheck and tests y Secret scan. Las dos pruebas históricas de proveedor externo no se contabilizan como nuevas aprobaciones.|
|GitHub Core|Core CI e identidad aprobados. [Federación base](https://github.com/Punto-Cero-System/punto-cero-system-core/actions/runs/52814293291/job/163483647236) aprobada, incluida restauración y TLS tras reinicio. [Federación universal](https://github.com/Punto-Cero-System/punto-cero-system-core/actions/runs/52814293291/job/163483646622) falló en checkout. Pruebas universales remotas sin ejecutar.|

El ensayo inicial falló por intentar usar loopback con la configuración estricta. Se usó una interfaz privada sin alterar la prohibición. También se observó que One agotaba su espera de lectura durante la validación de las siete evidencias. La optimización del registro por revisión y la espera acotada corrigieron ese comportamiento. Los resultados finales excluyen los intentos intermedios y no suman pruebas solapadas.

Reproducción local en un entorno efímero Linux con Docker, Node 24, Python 3.12 y PostgreSQL 17. Seguir los pasos de [federated-identity.yml](https://github.com/Punto-Cero-System/punto-cero-system-core/blob/68ef60a156b934571b47b938b4ac53e5e7c84e71/.github/workflows/federated-identity.yml). Utilizar las tres revisiones fijadas en external/one, external/system y external/governance. System 39885a1 coincide funcionalmente con e451962. El entorno local usó este último, que solo añade el informe previo. Crear servicios desechables y ejecutar la preparación SQL del workflow. FEDERATED_PG_CONTAINER debe identificar exclusivamente el contenedor temporal de identity_test, porque el ensayo modifica su TLS, detiene el servicio y restaura una copia.

```bash
export FEDERATED_PROFILE=universal
export PYTHONPATH=core:consumers:.
python core/runtime_bridge/tests/federated_identity/test_production_composition.py
python core/runtime_bridge/tests/federated_identity/run.py
```

Las líneas UNIVERSAL, DENIED, INTERRUPT y Backup restored contienen los resultados. Las referencias cambian en cada ejecución. No conectar el ensayo a bases compartidas.

## I. Criterios originales

Los porcentajes expresan criterios íntegros por fase en el entorno indicado. Los controles heredados sin cambios conservan las evidencias de B1-CLOSURE-01. No hay promedio de madurez comercial.

|Fase|Acreditados|Porcentaje|Criterios y límite|
|---|---:|---:|---|
|38|8/8|100 %|PASS técnico aislado. Las autoridades de ejecución se integraron con los contratos reales y datos institucionales sintéticos. Los seis controles tuvieron pruebas negativas individuales. No implica aprobación de Governance real.|
|39|11/12|91,7 %|PARTIAL. Se añade el criterio 9 de interrupciones y recuperación del núcleo. Falta 8, secretos en infraestructura oficial.|
|40|8/11|72,7 %|PARTIAL. Se suma el criterio 9 de recorrido universal. No se acredita 10 por el fallo actual de CI. Quedan pendientes 7 y 8 por ciclo completo del despliegue y recuperación conjunta.|
|41|8/10|80 %|PARTIAL. 1–6, 8 y 9 acreditados en aislamiento. 7 y 10 pendientes por regresiones completas y CI. El arranque simultáneo de procesos de 6 no certifica la operación de todas las imágenes en staging.|

## J. Pendientes internos

- **P0 de operación.** Ejecutar los tres archivos Compose con imágenes aprobadas y el paquete de puertos oficial, reiniciar el conjunto completo y comprobar un nuevo despacho universal tras recuperar Core. El ensayo actual usa procesos locales y un listener dentro del proceso de integración.
- **P1.** Completar conmutación a la versión anterior de imágenes y restauración de MongoDB siguiendo infrastructure/docker/PRIVATE-STAGING.md. PostgreSQL ya fue restaurado de forma aislada. No restaurar nonces ni autorizaciones obsoletas.
- **P1.** Correlacionar el efecto de cada futuro consumidor con el registro de reconciliación antes de permitir operaciones irreversibles. Las ventanas 3 y 4 requieren investigación manual. El núcleo impide la repetición automática.
- **P2.** Completar análisis de dependencias Python e imágenes, y repetir las regresiones externas pendientes. El bloqueo de lectura de Governance corresponde al aprovisionamiento de K.

## K. Aprovisionamiento y activación

|Responsable y recurso|Variable o archivo, formato y ubicación|Acción y aceptación|Dependencia|
|---|---|---|---|
|Core / administrador GitHub|GOVERNANCE_READ_TOKEN, secreto de Actions de Core limitado a lectura de contenidos de Governance|Autorizar acceso a la revisión fijada y repetir ambos trabajos de 52814293291. Deben terminar en verde.|Administrador de los dos repositorios privados|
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

## L. Dictamen

- **B1 TECHNICAL CLOSURE — PARTIAL**
- **B1 TECHNICAL INTEGRATION — PASS** en la ruta universal aislada.
- **STAGING TECHNICAL READINESS — NOT READY**
- **STAGING REAL CERTIFICATION — PENDING**
- **PRODUCTION — NO-GO**

No habilitar todavía el login universal de staging. Repetir primero el trabajo remoto universal, el ciclo completo de imágenes y la reversión con proveedores autorizados. No se inició el Bloque 2.
