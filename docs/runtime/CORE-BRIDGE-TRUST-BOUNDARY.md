# Core Bridge: frontera de confianza

Runtime confía en Core únicamente mediante un canal de servicio autenticado:
la infraestructura de transporte debe verificar la identidad del servidor Core
y establecer la identidad de Runtime en cada solicitud. Core confía en Runtime
solo después de verificar la identidad de servicio emitida por infraestructura.
HTTPS, una red privada, un header, un token manual o un flag no demuestran por
sí solos estas garantías.

La identidad de servicio pertenece a infraestructura. No sustituye la identidad
ni la autorización de usuario, que corresponden a Core Identity / Authorization;
las capacidades corresponden a Core Capability. Runtime no toma esas decisiones.

`AuthenticatedCoreTransport` define la responsabilidad del transporte, pero su
tipo no prueba que una implementación se autentique. Su implementación real
debe rechazar el envío si falta identidad de servicio o verificación del servidor
y devolver `CORE_BRIDGE_TRANSPORT_UNAVAILABLE` con el motivo correspondiente.
Si no hay transporte configurado, el cliente devuelve ese estado con
`transport_not_configured`. Los dobles de prueba no son autenticación.

El cliente no está conectado a la composición ni a providers productivos.
Faltan proveedor de certificados, configuración TLS y verificación mutua,
rotación, despliegue y verificación operativa de la identidad de servicio.
Hasta que se aprueben e implementen, no debe activarse el transporte; la ausencia
de infraestructura permanece fail-closed.
