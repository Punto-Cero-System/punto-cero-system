# SYSTEM-STABILITY-REPORT.md

## 1. Componentes que pueden declararse estables

- Runtime Contracts: contratos neutrales compartidos, versión 1.0.0.
- Runtime Bridge: transporte base, health y versionado.
- Runtime (system-runtime): runtime por dominios, fundación.
- Universal Adapter: validación y transformación neutral.
- Context Engine: modelos de contexto universal.
- Consumer Registry: registro y validación de consumidores.

## 2. Componentes que no deben declararse estables

- core-client: sin conexión real al Core L1.
- apps/portal y apps/gateway: base UI, sin APIs productivas.
- consumers legal/medical/business: espacios reservados.
- Paquetes system-*: módulos de dominio internos.
- execution-orchestration, governance-runtime, policy-runtime: internos.
- sdk, context: placeholders.

## 3. Justificación técnica

La estabilidad se otorga a componentes con responsabilidad definida, contratos neutrales, ausencia de dependencias verticales y validación estructural. Los componentes sin conexión real, sin implementación o en estado placeholder no pueden declararse estables.
