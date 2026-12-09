# Requisitos de identidad de servicio para Core Bridge

## Alcance y estado

Este documento define requisitos pendientes de aprobación; no habilita
infraestructura ni providers. Runtime y Core deben autenticarse mutuamente por
un canal de servicio antes de intercambiar solicitudes de Bridge. La identidad
de servicio no es identidad de usuario ni autorización: esas decisiones
permanecen en Core Identity / Authorization; las capacidades, en Core Capability.

## Infraestructura encontrada

- [CoreBridgeClient](../../packages/runtime-infrastructure/src/adapters/core-bridge/CoreBridgeClient.ts)
  reconoce `CORE_BRIDGE_URL` y requiere una URL HTTPS, pero no configura TLS ni
  demuestra identidad. No está conectado a la composición de authorities.
- [AuthenticatedCoreTransport](../../packages/runtime-infrastructure/src/adapters/core-bridge/AuthenticatedCoreTransport.ts)
  es una interfaz, no un transporte autenticado implementado. Sin transporte,
  el cliente devuelve `CORE_BRIDGE_TRANSPORT_UNAVAILABLE`.
- El [Core Client de ejecución](../../packages/core-client/src/http/execution-client.ts)
  dispone de configuración HTTPS, CA, nombre de servidor y certificado y clave
  de cliente opcionales. La [composición Runtime](../../apps/system-runtime/src/runtime-composition.ts)
  consume `CORE_HTTP_*` y `CORE_TLS_*` para ese cliente, no para Core Bridge.
  Su configuración no acredita que Bridge tenga autenticación mutua.
- El [Compose de staging](../../docker-compose.staging.yml) y su
  [ejemplo de entorno](../../.env.staging.example) describen montajes de
  archivos externos de CA, certificados y claves para el cliente de ejecución.
  Son configuración declarada, no evidencia de despliegue, material emitido o
  validación operativa. `/run/secrets` en ese Compose son montajes de archivos;
  no se ha identificado allí un gestor de secretos.
- En las rutas de Runtime y Core Client revisadas no se identificó un proveedor
  de identidad de servicio ni un gestor de secretos conectado a Bridge. La
  aprobación de variables y de infraestructura externa no se puede comprobar
  a partir del repositorio. `CORE_BRIDGE_URL` es una opción de código, no
  evidencia de aprobación o despliegue.
- El transporte HTTP de Bridge en Core, revisado como referencia externa, es
  una aplicación WSGI sin listener ni verificador de servicio configurado por
  defecto. La conectividad privada y el verificador corresponden al host.

## Requisitos para activar

### Identidad de Runtime

Infraestructura debe emitir una identidad de workload para Runtime, única y
autorizada para el servicio y el ambiente correspondiente. Core debe verificar
esa identidad mediante un componente confiable del host y aceptar únicamente
la identidad registrada para Runtime. La cadena de emisión, los identificadores
exactos y el mecanismo de registro requieren aprobación. No se aceptan headers
arbitrarios, flags, tokens manuales ni la dirección de red como prueba.

### Identidad de Core y autenticación del canal

Runtime debe verificar que el servidor es el servicio Core esperado para el
ambiente correspondiente. Se requiere un canal cifrado con autenticación mutua
de servicio; mTLS con certificados emitidos por una autoridad aprobada es el
mecanismo previsto, sujeto a aprobación y provisión de infraestructura. Si un
proxy o service mesh termina el canal, debe garantizarse y verificarse la
identidad en cada tramo y la entrega confiable de identidad al verificador de
Core; un header no verificado no cumple este requisito.

La implementación real del transporte debe rechazar el envío ante identidad de
Runtime ausente o verificación de servidor indisponible. Ningún tipo, URL HTTPS
o doble de prueba constituye por sí mismo prueba de autenticación.

### Validación del servidor

El transporte debe comprobar la cadena contra un trust bundle aprobado, la
vigencia, el nombre o identidad esperada y el estado de revocación según la
política aprobada. Certificados inválidos, expirados, revocados, identidades
inesperadas o validación imposible deben impedir la comunicación; no se permite
desactivar la verificación ni recurrir a un transporte alternativo.

### Rotación y revocación

Infraestructura debe definir emisión, entrega segura, renovación, recarga,
retirada y rotación de certificados, claves y trust bundles en ambos extremos,
sin almacenar secretos en el repositorio. Debe especificar también responsables,
caducidad, procedimiento de revocación y recuperación ante compromiso,
incluyendo cómo verificar revocación y cómo tratar fallos de esa verificación.
Durante y después de la rotación solo se aceptan identidades y material
vigentes y aprobados; ante incertidumbre se mantiene fail-closed. Los plazos y
el proveedor están pendientes de aprobación.

### Ambientes

- **Pruebas locales:** usar dobles aislados; no constituyen prueba de identidad
  ni requieren activar Core real.
- **Staging:** infraestructura y material no productivos, con identidades,
  trust bundles y conectividad aislados; validar autenticación mutua, errores,
  renovación y revocación antes de cualquier activación.
- **Producción:** identidades y material propios, independientes de staging,
  gestionados por infraestructura aprobada y accesibles solo al workload
  autorizado. No reutilizar credenciales entre ambientes.

## Bloqueadores

Faltan aprobación de identidades y emisor, proveedor y entrega de certificados,
gestión de secretos, transporte autenticado real de Bridge, configuración TLS
en ambos extremos, verificador de identidad en Core, rotación y revocación,
conectividad y despliegue aprobados y pruebas operativas por ambiente. Hasta
resolverlos, los providers y la integración de Bridge permanecen desconectados
y fail-closed.
