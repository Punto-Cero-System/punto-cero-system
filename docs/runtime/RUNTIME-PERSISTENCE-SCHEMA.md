# Contrato interno propuesto: persistencia Runtime

Estado: **modelo inicial aprobado; infraestructura pendiente**. No existe una
base configurada, una migracion aplicada ni un repositorio PostgreSQL conectado.
Este documento no cambia contratos publicos ni convierte registros en evidencia
de autenticidad, autorizacion o admission.

## Propiedad y limites

- Administrador logico: Runtime Platform; rol de base de datos y permisos:
  pendientes de designacion. Se propone un esquema SQL exclusivo
  `runtime`, independiente de los esquemas de Core L1.
- Motor: PostgreSQL; version, instancia y entorno de pruebas pendientes de
  aprobacion. No se presupone que una instancia existente sea accesible.
- Solo se guarda informacion operacional sobre solicitudes y ejecuciones de
  Runtime. Las referencias a consumidores son opacas y no son identidad
  verificada. No se crean registros maestros de usuarios, identidades,
  licencias, workspaces o capacidades, ni relaciones a tablas de Core.
- No guardar payloads, envelopes, evidence, resultados de Authorities,
  credenciales ni datos personales en metadata. La metadata operacional debe
  limitarse a `{}` hasta que se apruebe una lista de campos.

## Modelo propuesto

Los identificadores y referencias son opacos, no vacios y generados o
seleccionados por el componente interno correspondiente, sin suponer que un
identificador enviado por un consumidor sea confiable. Los timestamps son
`timestamptz`. La referencia externa de evidencia no demuestra su procedencia.

| Tabla | Campos minimos propuestos | Relaciones e invariantes |
|---|---|---|
| `runtime.runtime_executions` | `execution_id` (clave primaria), `consumer_reference`, `operation_reference`, `state`, `created_at`, `updated_at` | Una fila por ejecucion Runtime. `updated_at >= created_at`. No representa la ejecucion Core como fuente de verdad. |
| `runtime.runtime_state_transitions` | `transition_id` (clave primaria), `execution_id`, `from_state`, `to_state`, `transition_result`, `created_at` | FK interna a `runtime_executions`. Una transicion rechazada no cambia el estado actual; el historico es inmutable. |
| `runtime.runtime_evidence_references` | `evidence_reference_id` (clave primaria), `execution_id`, `external_reference`, `provider_reference`, `verification_status`, `created_at` | FK interna a `runtime_executions`. Solo referencias externas; no guardar evidencia ni usar `verification_status` como prueba de verificacion. |
| `runtime.runtime_audit_records` | `audit_id` (clave primaria), `execution_id`, `event_type`, `event_metadata`, `created_at` | FK interna a `runtime_executions`; metadata `jsonb` limitada a `{}`. El uso de referencias para eventos previos a la creacion de una ejecucion requiere un diseno adicional. |

La migracion propuesta usa claves `text`. La preparacion interna registra
transiciones `accepted` o `rejected` y limita referencias de evidencia a
`unverified` o `unavailable`; no existe un estado verificado implementado.
La unicidad de referencias externas y la lista de eventos quedan pendientes de
aprobacion; no se deben inferir de payloads externos. `execution_id` se genera
internamente por solicitud con UUID; la identidad de consumidor recibida se
registra solo como referencia no confiable.

Los estados corresponden a la maquina interna existente: `REQUEST_RECEIVED`,
`UNTRUSTED_CONTEXT_RECEIVED`, `AUTHORITIES_RESOLVED`, `ADMISSION_VALIDATED`,
`EXECUTION_ALLOWED` y `CORE_EXECUTION_REQUESTED`. Persistirlos no emite recibos
de admission ni reemplaza las comprobaciones en memoria. Una actualizacion de
estado y su transicion aceptada deberan ser atomicas y controlar concurrencia
contra el estado esperado; el repositorio debera impedir saltos de estado.
La migracion por si sola no impide saltos, ni valida `from_state`, `to_state`
o el resultado contra el estado actual.
El flujo oficial conserva temporalmente en memoria las transiciones y las
referencias de evidencia anteriores a Admission; no se consideran persistidas.
Tras una Admission aceptada y la validacion estructural del envelope, crea la
ejecucion con su estado inicial en una sola escritura, registra la auditoria y
vuelca los registros temporales antes de permitir el despacho. Las transiciones
posteriores se registran antes de actualizar la maquina en memoria. El ultimo
paso Core se registra en `RuntimeOrchestrator` antes del despacho. Si falla una
escritura obligatoria, se detiene el flujo con error controlado.

La ejecucion y su estado inicial comparten la misma fila. El volcado completo
no es una transaccion unica: una escritura inicial o registros parciales pueden
permanecer si otra escritura falla; no se considera ejecucion completada.
La idempotencia, recuperacion y atomicidad entre registros diferentes quedan
pendientes.

Las referencias de evidencia registradas son `evidenceId` y `providerId`
del verificador configurado; solo se almacenan como `unverified` y no se usa
el registro como prueba de autenticidad. No existe verificador real configurado.
La composicion actual no configura persistencia y permanece fail-closed. La
implementacion en memoria se inyecta explicitamente solo en tests. La
inaccesibilidad fisica de modulos internos para consumidores aun requiere
restricciones de exports o aislamiento; los tests solo verifican solicitudes y
dependencias de los consumidores presentes en este repositorio.

## Migraciones e indices

La migracion versionada propuesta es
[0001_runtime_persistence.sql](../../packages/runtime-infrastructure/migrations/0001_runtime_persistence.sql):
crea el esquema exclusivo, las cuatro tablas, claves internas e indices de
consulta por `(execution_id, created_at)` para transiciones, evidencia y
auditoria. Los indices de claves primarias son implicitos. Triggers impiden
actualizar o borrar historicos y borrar ejecuciones por vias ordinarias; no
sustituyen la politica de privilegios, no bloquean `TRUNCATE` ni protegen contra
un administrador privilegiado. Una nueva verificacion de evidencia requiere un
registro nuevo.
Crear el esquema requiere privilegios especificos y aprobacion del responsable
tecnico.

No se ejecutara ninguna migracion hasta aprobar el SQL, el propietario y un
destino aislado. No se alteraran estructuras existentes ni esquemas Core. Una
reversion que elimine tablas o datos es destructiva y requiere autorizacion
especifica; no se aplicara automaticamente. El sistema de migracion, control de
versiones y proceso de revision aun deben elegirse.

## Retencion y acceso

Plazos de retencion, archivo y eliminacion: **pendientes**; no se permite
borrado automatico ni se asume retencion indefinida aprobada. Deben definirse
plazos por tabla, acceso, cifrado, tratamiento de incidentes y proteccion de
auditoria antes de almacenar datos reales. Se recomienda separar el rol de
migracion del rol operativo y limitar permisos de auditoria a insercion y
lectura, sujeto a la politica aprobada.

## Configuracion y dependencias

No existe configuracion Runtime PostgreSQL aprobada. Nombres propuestos:
`RUNTIME_DATABASE_URL` **o** `RUNTIME_DATABASE_HOST`,
`RUNTIME_DATABASE_PORT`, `RUNTIME_DATABASE_NAME`, `RUNTIME_DATABASE_USER`,
`RUNTIME_DATABASE_PASSWORD`. Precedencia, TLS y validacion quedan pendientes;
no deben coexistir configuraciones ambiguas ni utilizarse valores por defecto
que provoquen conexiones accidentales. Nunca registrar valores o secretos.

El artefacto compilado local
`packages/infrastructure/postgres/dist/config.js` usa `PG_HOST`, `PG_PORT`,
`PG_DATABASE`, `PG_USER`, `PG_PASSWORD`, `PG_POOL_MAX`, `PG_POOL_MIN`,
`PG_POOL_IDLE_TIMEOUT` y `PG_POOL_CONNECTION_TIMEOUT`. Su pool en
`dist/connection.js` pertenece al artefacto PostgreSQL local, no a una
integracion Runtime mantenible del workspace. No constituye configuracion
Runtime aprobada. `runtime-infrastructure` declara `pg` para una futura
composicion PostgreSQL. Al ejecutar el build solicitado, pnpm instalo
automaticamente `pg` y actualizo el lockfile, pese a la instruccion de no
instalar dependencias. Los adaptadores reciben un
cliente inyectado: no importan el driver, leen el entorno del proceso, crean
pools ni realizan conexiones automaticamente. La lectura de configuracion
recibe un mapa de variables explicito y no suministra valores por defecto.
La politica TLS y la compatibilidad con la version PostgreSQL objetivo siguen
pendientes.

La implementacion en memoria es exclusivamente un doble para pruebas; no
reemplaza persistencia durable. El adaptador PostgreSQL usa consultas
parametrizadas y una unica sentencia para actualizar el estado y agregar una
transicion aceptada. Los tests usan un cliente simulado, no ejecutan SQL ni
prueban el servidor o las migraciones. Guardar una referencia o un estado no
verifica evidencia ni autoriza ejecucion. La validacion rechaza campos de
evidencia y metadata adicionales, pero no puede determinar si una cadena
arbitraria contiene un secreto o evidencia: la procedencia y el formato de
referencias requieren controles antes de la integracion real.

## Validacion de limites y pendientes

El modelo propuesto no contiene entidades maestras Core, no modifica sus
contratos ni interpreta una referencia como prueba de confianza. Su uso real
requiere:

1. Aprobacion del rol PostgreSQL, version objetivo y politica de retencion.
2. Aprobacion de procedencia de identificadores, campos futuros de metadata,
   estados de verificacion, idempotencia y semantica de concurrencia.
3. Configurar el puerto interno mediante composicion privilegiada y verificar
   su politica de fallo cerrado extremo a extremo contra infraestructura real
   autorizada, sin conectar Application directamente a PostgreSQL.
4. Aprobar configuracion y base aislada de pruebas antes de aplicar migraciones
   o verificar lecturas y escrituras. No ejecutar pruebas contra produccion.
5. Resolver la integracion del flujo y la evidencia Core real por separado;
   entretanto la evidencia permanece `unavailable` y fail-closed.
