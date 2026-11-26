# ONE-CONSUMER-CONTRACT-CONSOLIDATION-DESIGN — Punto Cero System

> Diseño de consolidación contractual (BLOQUE 48).

## Contratos auditados

- `OneExternalConsumerContract`
- `ConsumerAccessFlowContract`
- `IdentityFederationContract`
- `ConsumerIdentityAccessContract`

## Evaluación

- Versión: todos usan `contract_version` (default 1.0.0).
- Compatibilidad Runtime Contracts v1.0.0: ✅ (traducción a RuntimeRequest).
- Ausencia de dependencia vertical: ✅.
- Ausencia de Core L1: ✅.

## Necesidad de contrato superior unificado

Se recomienda definir `OneConsumerContract v1.0.0` como contrato superior que consolide:
- identity context
- universal context
- workspace
- capabilities
- authorization
- runtime execution reference
- contract version

Sin implementar todavía (requiere cambios mayores y aprobación).

## Decisión

Mantener contratos actuales hasta aprobación de unificación. No se implementó.