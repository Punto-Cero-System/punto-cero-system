# Propuesta de despliegue seguro: Core Bridge

## Estado y alcance

Esta propuesta no activa Core Bridge, providers ni infraestructura. Requiere
aprobación y validación antes de su implementación. Complementa los
[requisitos de identidad](./CORE-BRIDGE-SERVICE-IDENTITY-REQUIREMENTS.md) y la
[frontera de confianza](./CORE-BRIDGE-TRUST-BOUNDARY.md).

En staging, el [Compose existente](../../docker-compose.staging.yml) declara
Runtime y Core en una red Docker, montajes de archivos de certificados y
variables `CORE_HTTP_*` y `CORE_TLS_*` para el cliente de ejecución. El
[ejemplo de entorno](../../.env.staging.example) contiene rutas de ejemplo, no
material emitido. El [Dockerfile Runtime](../../apps/system-runtime/Dockerfile)
crea una imagen Node y ejecuta el proceso como `node`.

Estos artefactos no demuestran un despliegue, identidad de servicio o canal
autenticado para Core Bridge. La red Docker y los montajes bajo `/run/secrets`
no son por sí mismos autenticación ni un gestor de secretos. No se debe asumir
que la imagen Core declarada hospede o proteja Core Bridge.

## Arquitectura propuesta

```text
Infraestructura aprobada
  CA / emisor de identidades + gestor de secretos + política de revocación
       |                                          |
       v                                          v
  identidad Runtime + confianza en Core     identidad Core + confianza en Runtime
       |                                          |
       v                                          v
System Runtime -- canal privado mTLS autenticado --> host Core Bridge
  CoreBridgeClient + transporte real                 verificador de Runtime
```

Los componentes, identidades, emisor y plataforma son propuestas pendientes,
no infraestructura existente. El canal debe quedar restringido a los servicios
autorizados; conectividad privada no sustituye autenticación.

## Identidades y canal

- **Runtime:** la infraestructura debe emitir y registrar una identidad de
  workload específica del servicio y del ambiente. Core debe verificar y
  aceptar únicamente esa identidad autorizada, no una identidad declarada en
  headers, flags, variables de entorno o tokens creados por Runtime.
- **Core Bridge:** infraestructura debe emitir una identidad de servidor
  específica del servicio y del ambiente. Runtime debe verificar la cadena
  contra la CA aprobada, vigencia, nombre o identidad esperada y revocación
  conforme a la política aprobada. Fallos o verificaciones imposibles cierran
  el canal.
- **Canal:** se propone mTLS entre el transporte de Runtime y el host de Core
  Bridge, con verificación de ambos extremos. El host debe vincular la identidad
  autenticada del cliente con su verificador de servicio. Si interviene un
  proxy o mesh, se requiere una frontera aprobada, autenticación en cada tramo y
  transferencia de identidad verificable: un header arbitrario no es prueba.
  TLS, DNS y `CORE_BRIDGE_URL` no son prueba de identidad por sí solos.

## Certificados y secretos

Infraestructura debe seleccionar una CA confiable, definir la emisión y
registro de identidades, proporcionar trust bundles y credenciales, y
restringir su uso a los workloads autorizados. No se debe incluir material
privado en el repositorio, imágenes, logs ni variables de entorno. La entrega
de claves y certificados debe utilizar un gestor de secretos o mecanismo de
plataforma aprobado, con permisos mínimos y acceso compatible con el usuario
del proceso. Los paths y variables del Compose actual no acreditan esta entrega.

## Rotación y revocación

Infraestructura debe definir responsables y procedimientos para emisión,
renovación, distribución, recarga y retirada de certificados, claves y CA.
Debe ensayar la transición y asegurar que la revocación o expiración de una
identidad impida su uso, incluyendo conexiones y sesiones persistentes. Se
requieren reglas aprobadas para consulta de revocación, indisponibilidad de
esa consulta y recuperación ante compromiso; ante incertidumbre, fail-closed.
No se fijan proveedor, plazos ni mecanismos operativos como si ya estuvieran
aprobados.

## Separación de ambientes

Staging y producción deben tener identidades, credenciales, confianza y
permisos separados, sin reutilizar claves. El acceso a cada ambiente debe
limitarse a sus workloads autorizados. Staging utilizará datos y material no
productivos para validar conectividad, fallos y ciclo de vida; producción
requiere aprobación independiente y verificación operativa propia.

## Responsabilidades

**Runtime**

- Usar únicamente un transporte suministrado por infraestructura que cumpla
  estas garantías y conservar fail-closed ante su ausencia o fallo.
- Enviar referencias permitidas, sin generar identidad, autorización o
  decisiones de Core. La identidad de servicio no es autorización de usuario.

**Infraestructura**

- Proveer identidad, CA, secretos, verificación mutua, red privada y host Core.
- Operar rotación, revocación, auditoría y recuperación, y verificar aislamiento
  y controles de cada ambiente antes del despliegue.

## Condiciones previas a la activación

1. Aprobar plataforma, topología, identidades, CA, confianza y políticas de
   acceso, rotación y revocación para cada ambiente.
2. Implementar y configurar un transporte autenticado real y un host Core
   Bridge con verificador de identidad de Runtime confiable.
3. Proveer credenciales y trust bundles mediante infraestructura aprobada;
   verificar identidad esperada y estado de revocación en ambos extremos.
4. Validar en staging, con material no productivo, autenticación mutua y rechazo
   de identidad ausente, incorrecta, expirada o revocada; probar rotación,
   indisponibilidad y ausencia de fallback.
5. Confirmar que los contratos y dependencias Core necesarios para cada
   provider están disponibles y aprobados; obtener aprobación independiente
   antes de cualquier conexión en producción.

Hasta completar esas condiciones, CoreBridgeClient permanece desconectado,
los providers permanecen unavailable y Runtime conserva fail-closed.
