# Authority Readiness Matrix

## Criterios

IMPLEMENTADO significa estructura existente, no validacion positiva real.
SIMULADO significa que hay dobles positivos en pruebas. UNAVAILABLE describe
el comportamiento de la composicion existente. LISTO PARA BACKEND REAL exige
un contrato de evidencia y una integracion verificable, no solo un puerto.

| Authority | Estructura | Pruebas positivas | Composicion existente | Listo para backend real |
|---|---|---|---|---|
| ConsumerTrustAuthority | IMPLEMENTADO: authority, servicio y repositorio | SIMULADO | UNAVAILABLE aun con configuracion encontrada | NO: falta autenticacion y validador de trust confiable. |
| SessionAuthority | IMPLEMENTADO: authority, servicio y repositorio | SIMULADO | UNAVAILABLE | NO: servicio no valida evidencia de sesion. |
| IdentityAuthority | IMPLEMENTADO: authority, servicio y repositorio | SIMULADO | UNAVAILABLE | NO: servicio no verifica ni vincula evidencia de identidad. |
| LicenseAuthority | IMPLEMENTADO: authority, servicio y repositorio | SIMULADO | UNAVAILABLE | NO: servicio no valida licencia con evidencia. |
| CapabilityAuthority | IMPLEMENTADO: authority, servicio y repositorio | SIMULADO | UNAVAILABLE | NO: servicio no valida evidencia ni autorizacion. |
| WorkspaceAuthority | IMPLEMENTADO: authority, servicio y repositorio | SIMULADO | UNAVAILABLE | NO: servicio no verifica evidencia ni vinculacion del workspace. |

[`createAuthorities`](../../packages/runtime-infrastructure/src/composition/createAuthorities.ts)
ya compone esas clases. Los puertos de Session, Identity, License, Capability
y Workspace aceptan `evidence?: unknown`, pero los servicios existentes no
la consumen; Consumer Trust usa un contrato distinto de credencial y validador.
No se ha demostrado que esos puertos, tal como estan, sean suficientes para
un backend real: faltan procedencia, semantica y vinculacion verificables.

No se crean adapters adicionales sin backend ni contrato verificado: ya
existen puntos de integracion y duplicarlos no implementaria validacion.
Mantener fail-closed hasta definir la fuente autorizada y adaptar las clases
existentes. El test de composicion real con evidencia simulada se detiene en
Consumer Trust; no demuestra resoluciones positivas de backend.

Ver [evidencia](./CORE-EVIDENCE-READINESS.md).
