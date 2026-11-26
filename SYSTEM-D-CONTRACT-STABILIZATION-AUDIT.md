# SYSTEM-D — CONTRACT STABILIZATION & RELEASE PREPARATION

## FASE 1 — Auditoría profunda de contratos

### Paquetes revisados:

| Paquete | Estado | Problemas |
|---------|--------|-----------|
| `packages/contracts` | 🟡 Parcial | Placeholders `%type%`, `%itype%` sin definir |
| `packages/core-client` | 🟡 Parcial | Version mismatch 0.2.0-next vs 0.1.0 |
| `packages/universal-adapter` | 🟡 Parcial | Fail-closed authorization sin foundation |
| `packages/consumer-registry` | 🟡 Parcial | Validación incomplete |
| `packages/system-runtime` | 🟡 Parcial | Implementación mixta TypeScript/Python |

### Riesgos identificados:

- 🔲 High: Authorization fail-closed deny bloquea consumidores
- 🔲 High: Placeholders sin resolver pueden causar runtime errors
- 🟡 Medium: Version mismatch entre packages
- 🟡 Medium: Documentación incompleta en interfaces públicas

---

## FASE 2 — Authorization Contract

### Estado: Authorization = Parcial

### Mínimo necesario v1.0:

- `AuthorizationDecision` interface con decision, reason, consumerId, capability, contextEnriched, foundationStage
- `AuthorizationPolicy` interface con id, name, description, effect, condition, priority

### Consumidor externo necesita:

1. Policies explícitas (no fallo-cerrado)
2. Foundation stage integration o bypass controlado
3. Mapping capability → authorization decision
4. Context enrichment para decisiones informadas

---

## FASE 3 — Licensing Contract

### Estado: Licensing = Parcial

### Planes existentes: open, pro, enterprise, custom (todos definidos)

### Límites: NO definidos explícitamente

### Contrato mínimo v1.0 necesario:

- `LicensePlan` interface con id, name, description, price, billingCycle
- `LicenseLimits` interface con maxConsumers, maxCapabilitiesPerConsumer, quotaPerPeriod
- `LicenseStatus` interface con plan, status, startedAt, expiresAt, consumed, remaining

---

## FASE 4 — Runtime Bridge

### Status Actual: Fail-closed

### Qué falta:

1. Bridge client configurado en universal-adapter
2. Unificación TypeScript-Python types
3. Execution flow: adapter → bridge → runtime → response

### Necesario:

- `RuntimeBridgeClient` interface con execute, healthCheck, status
- `RuntimeRequest`/`RuntimeResponse` types for TypeScript-Python unification