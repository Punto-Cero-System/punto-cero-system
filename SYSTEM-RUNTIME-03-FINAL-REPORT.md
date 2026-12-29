# SYSTEM-RUNTIME-03 · Interoperabilidad Core–Runtime

**PARTIAL para P13.7. NO-GO para producción.** Se verificaron los dos procesos
y el protocolo privado con proveedores de prueba. La admisión de consumidores
reales sigue cerrada.

## Revisiones y alcance

| Fuente | Revisión |
|---|---|
| System inicial, runtime/system-runtime-01 | `7acc200589b6c85f9d62370d17aab9281547f0ab` |
| System final ejecutable | `cc77beb77158f35a22bd9c33c71a6ffe94dfef1f` |
| Core, development/core-authority-cloud | `19080f6bb90247f84b73a8b0179020ca61d254f7` |
| Infrastructure CLOUD-14 | `fbf3595888fd45c8f987c947337144e291895fb2` |
| Governance CLOUD-07 | `f2b3420e90336474bd4ccf61ff45d17f36fbbae7` |

El commit posterior incorpora únicamente este informe. Para identificar ese
cierre documental usar `git log -1 --format=%H -- SYSTEM-RUNTIME-03-FINAL-REPORT.md`.
SHA-256 local de los JS compilados, manifiestos y lockfile
`b668bc5e12070ce481aa1e726cdd8ee0beb4bb8be1f001bd4c40daa210eabdab`.
El digest no acredita una imagen remota. Acceso de lectura correcto a los
tres repositorios externos. Sin despliegue ni cambios de contratos.

## Conexión y evidencia

Se inspeccionaron core/http_host, runtime_bridge/governed.py, bindings.py,
listener.py e integration/authority_contracts.py. El listener de
create_governed_server es el destino gobernado. El host HTTP anterior
conserva su propio readiness. La única construcción concreta de
OfficialProviders encontrada en esta revisión está en las pruebas de Core.

System compone CoreBridgeClient con transporte mTLS de origen único,
certificado de cliente, CA, nombre de servidor, límite de respuesta,
cancelación y comprobación de X-Core-Trace. Exige configuración v1 y usa
las rutas v1. El servidor no negocia una versión de release.
El ensayo arrancó el listener Python y el servidor Node L2 en procesos
distintos con certificados efímeros. Se usaron los proveedores de prueba de
Core, incluida una sesión ligada por el host. No hubo credenciales productivas.

| Operación bajo /internal/v1 | Resultado local |
|---|---|
| consumer/validate | FOUND para el consumidor del ámbito |
| identity/resolve | IDENTIFIED |
| workspace/resolve | FOUND y rechazo de workspace de otra organización |
| capability/resolve | resolved y denegación sin permiso |
| license/evaluate | resolved con fecha UTC actual |
| evidence/get | Siete constancias cotejadas íntegramente y rechazo fuera de alcance |

El cliente saliente de L2 ejecutó POST /api/v1/ejecutar con HTTP 200 y
capacidad resuelta. Se comprobaron X-Request-ID, X-Core-Trace,
referencia_ejecucion y las referencias de las constancias. La autorización
es una determinación de Core dentro de la operación. No hay una séptima
consulta de autorización. Las consultas de consumidor, identidad y capacidad
pueden ejecutar la operación del ámbito en Core. No se usan como sondas
periódicas ni se fabrican referencias a partir del cuerpo HTTP.

La prueba invocó el cliente de la composición directamente. El acceso
público POST /runtime/execute sin confianza siguió en 503. El adaptador
comprueba la evidencia antes de entregar el resultado al pipeline admitido.
La referencia posterior a la ejecución no sustituye la evidencia previa de
sesión, identidad, licencia, capacidad y workspace exigida por Runtime.

## Readiness observado

| Control | Local | Evidencia o condición pendiente |
|---|---|---|
| Persistence | PASS | PostgreSQL 19, escritura, lectura y rollback |
| Consumer Registry | false | Una consulta de prueba no acredita el registro efectivo |
| Workspace Admission | false | Falta admisión oficial con pertenencia y tenant |
| Capability Validation | false | Falta vincular la capacidad al contexto autenticado de L2 |
| License Validation | false | Falta licencia oficial de la sesión y su entitlement |
| Authorization | false | Falta proyección autorizada previa a la admisión |
| Consumer Trust | false | Falta verificar usuario, consumidor y credencial |
| Core Endpoint | PASS local | GET /health/ready por mTLS, 403 y 503 cierran el control |

**2/8 locales con proveedores de prueba. Ningún control certificado en producción.**
L2 devolvió 503 degraded. Solo persistence y coreEndpoint tienen comprobaciones
dinámicas. Los otros seis siguen cerrados en la composición. El 200 agregado
del servidor Core no prueba por separado esos controles ni autentica al usuario.

## Login universal y responsabilidades

SessionFacts controla expiración, revocación, identidad, organización,
workspace y consumidor en Core. El certificado acredita al servicio.
Falta el contrato que vincula cada petición con la sesión de usuario en
load_scope. Las seis consultas no emiten sesiones ni assertions. Se conservó
el rechazo ante confianza indisponible. No se implementaron login, logout,
emisión ni revocación de assertions sin el emisor y el protocolo oficiales.

| Consumidor | Pendiente de acreditar por el propietario y Core Identity |
|---|---|
| One | Registro, sesión, audiencia y capacidades |
| Legal | Federación con su autoridad existente, sin duplicar identidad |
| Medical | Identidad, organización, permisos y aislamiento |
| Business | Tenant, workspace, licencia y catálogo |
| System AI | Contexto completo y Execution Gate, además de autorización |

Todos requieren issuer, audience, scopes, referencia de credencial y estado
de confianza comprobados en servidor. Governance CLOUD-07 exige revalidar
el contexto en cada consulta. Su evaluación no concede acceso ni sirve como
credencial. Pendientes logout efectivo, revocación entre servicios y ensayo
positivo y negativo con dos organizaciones reales.

## Persistencia y resultados

- Build de 10 proyectos correcto. 236/236 casos de regresión y contratos,
  sin fallos ni omisiones. Se usó Core 02 para las pruebas Python.
- 1/1 integración PostgreSQL aislada. Se rechazaron duplicados de ejecución,
  transición obsoleta y escritura con conexión perdida. Se verificó reconexión.
- 1/1 interoperabilidad gobernada. Rechazos por falta de certificado, servicio
  revocado, sesión expirada o revocada, organización distinta, licencia revocada,
  capacidad indebida, evidencia fuera de ámbito y traza discordante. La caída
  simulada del proveedor cerró disponibilidad y su recuperación la restableció.
- Total 238/238, incluidos los 237 anteriores. No se atribuyen a este ensayo
  las 563 pruebas ni los 20 hashes informados por Core.
- Se ejercitó explícitamente RuntimePersistenceSession con el resultado real
  del cliente. Tras reiniciar PostgreSQL se recuperaron las siete referencias
  de una misma traza. El pipeline conserva el estado unverified del contrato
  de almacenamiento. No se persistieron credenciales ni cuerpos de evidencia.
  El rechazo de claves duplicadas no garantiza idempotencia HTTP entre reintentos.
  Un fallo tras ejecutar Core exige reconciliación antes de repetir.

## Reproducción local

Desde la raíz de System con Node 24, pnpm 11.3.0, Python con pytest, OpenSSL
y PUNTO_CERO_CORE_ROOT apuntando al checkout Core indicado. Usar exclusivamente
un PostgreSQL aislado con el esquema de pruebas ya provisionado, socket Unix,
puerto 5432, base postgres y usuario local. TEST_PG_SOCKET es el directorio
del socket. La prueba escribe historial. No usar una base compartida.

```bash
set -e
export PYTHONDONTWRITEBYTECODE=1
pnpm --filter punto-cero-system-runtime... --filter punto-cero-sdk... install --frozen-lockfile
pnpm --filter punto-cero-system-runtime... --filter punto-cero-sdk... run build
node apps/system-runtime/dist/artifact.js
node --test apps/system-runtime/test/*.test.cjs packages/{core-client,runtime-application,runtime-infrastructure,universal-adapter}/test/*.test.cjs
CORE_HTTP_ENVIRONMENT=test RUNTIME_DATABASE_HOST="$TEST_PG_SOCKET" RUNTIME_DATABASE_PORT=5432 RUNTIME_DATABASE_NAME=postgres RUNTIME_DATABASE_USER="$(id -un)" node --test apps/system-runtime/test/postgres.integration.cjs
PYTHONPATH="$PUNTO_CERO_CORE_ROOT:$PUNTO_CERO_CORE_ROOT/core" TEST_PG_SOCKET="$TEST_PG_SOCKET" python apps/system-runtime/test/governed.py
```

## Staging y cierre pendiente

Estas instrucciones actualizan el diagnóstico anterior de RENDER.md para Core 02.
En un checkout limpio generar el manifiesto con el build anterior. Operations
debe proporcionar CORE_HTTP_ENDPOINT y CORE_BRIDGE_URL con el mismo origen
HTTPS privado aprobado, CORE_HTTP_VERSION=1, CORE_HTTP_ENVIRONMENT=production
para TLS estricto fuera de loopback, CORE_HTTP_ALLOW_INSECURE_LOOPBACK=false,
CORE_TLS_CA_FILE, CORE_TLS_SERVER_NAME, CORE_TLS_CLIENT_CERT_FILE y
CORE_TLS_CLIENT_KEY_FILE montados desde el gestor de secretos. Configurar
RUNTIME_DATABASE_URL con TLS verificado o los campos individuales de ENV.md.
Usar RUNTIME_HOST=0.0.0.0, PORT de plataforma y RENDER_GIT_COMMIT de la release.
Arranque con `node apps/system-runtime/dist/main.js`. No exponer el listener
Core ni habilitar tráfico productivo.

- **P13.7, Core y System** deben suministrar proveedores oficiales, verificación
  de servicio, binding de sesión y contexto por petición, proyección de decisiones
  y evidencia previa, además de persistencia de record_execution. Integrar esos
  contratos con admisión y los seis controles pendientes. Governance debe aprobar
  el alcance. No activar tráfico mientras falte cualquiera.
- **P13.8, Operations** debe aportar URL y release aprobadas, referencias de
  secretos, mTLS, OIDC y JWKS, rotación, alarmas entregadas, restauración y
  rollback ensayado. Comprobar /health/live 200, /runtime/info contra revisión
  y digest y /health/ready 200 healthy con 8/8 en la misma ventana. Registrar
  UTC, responsable, latencia, códigos y referencias de correlación sin payloads.
  Ante discrepancia, pérdida de autoridad o evidencia, retirar tráfico, reconciliar
  operaciones pendientes, restaurar la release aprobada previa y repetir controles.
- **P14, propietarios de consumidores** deben demostrar registros efectivos,
  catálogos y ciclo de vida por tenant. Queda pendiente el ensayo remoto
  autorizado de CLOUD-14 y el control de acceso real de CLOUD-07.
