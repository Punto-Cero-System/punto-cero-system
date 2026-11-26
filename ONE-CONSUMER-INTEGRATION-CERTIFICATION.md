# ONE-CONSUMER-INTEGRATION-CERTIFICATION — Punto Cero System

> Unificación de registro + alineación de contratos + foundation para Punto Cero One (BLOQUE 13).
> Sin migración de usuarios, sin cambios de login, sin modificar One, fail-closed.

## 1. Estado inicial

- One existía como consumidor conceptual con manifest v0.1.0 y capacidades declaradas.
- No había definición oficial unificada (registro + capacidades + contexto) alineada a v1.0.0.
- Contexto y capacidades no estaban alineados formalmente a SystemContext.

## 2. Cambios realizados

- Actualizado `one-consumer-manifest.json` a definición oficial:
  - `consumer_id: punto-cero-one`
  - `type: one`
  - `version: 1.0.0`
  - `status: registered`
  - `capabilities: []`
  - `context_requirements: []`
  - `contract_version: 1.0.0`

No se modificó código de One, System Runtime, Runtime Bridge, Universal Adapter ni Core L1.

## 3. Contratos alineados

- One depende únicamente de Runtime Contracts (`RuntimeRequest`/`RuntimeResponse`), Universal Consumer Adapter y Runtime Bridge.
- Contexto universal (`UniversalContext`) define identity/organization/workspace/tenant/license/environment/consumer/vertical/capabilities.
- Flujo validado: One → OneConsumerAdapter → Universal Adapter → Runtime Bridge → System Runtime.

## 4. Capacidades definidas

Separación:

Capacidades System:
- identity.resolve
- context.resolve
- authorization.check
- license.validate

Capacidades One:
- one.community.read
- one.community.publish
- one.content.share
- one.profile.manage

Matriz:

| Capability | Responsable | Estado |
|---|---|---|
| identity.resolve | System | definida |
| context.resolve | System | definida |
| authorization.check | System | definida |
| license.validate | System | definida |
| one.community.read | One | definida |
| one.community.publish | One | definida |
| one.content.share | One | definida |
| one.profile.manage | One | definida |

## 5. Contexto definido

System entrega:
- IdentityContext
- OrganizationContext
- WorkspaceContext
- LicenseContext
- ConsumerContext

One consume:
- OneContext (alias de UniversalContext)

Sin lógica de negocio.

## 6. Validaciones

- Manifest JSON válido (parseado con Node).
- TypeScript de `OneConsumerAdapter` compila (`tsc --noEmit`).
- Fail-closed mantenido (contexto ausente, bridge no disponible).
- Sin imports hacia Legal/Medical/Business/Core L1 en cambios.

## 7. Riesgos pendientes

- Registro en memoria (`DefaultConsumerRegistry`) no persistente.
- No hay conexión real por defecto (bridge client no inyectado).
- Migración de identidad y autenticación aún pendiente.
- Acoplamiento histórico a Legal en One.

## 8. Próximo paso

BLOQUE 14 — One Identity Bridge Foundation (implementación controlada, solo tras aprobación explícita).  
No continuar automáticamente.