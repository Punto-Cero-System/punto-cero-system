# SYSTEM-RC-2 — AUTHORIZATION FOUNDATION IMPLEMENTATION

## Proyecto

**Punto Cero System**

Repositorio:

```text
C:\Users\darwi\punto-cero-system
```

---

# Objetivo

Implementar la primera versión funcional de Authorization Foundation dentro de System Core.

La prioridad es liberar la capacidad del Core para soportar consumidores futuros sin romper la arquitectura existente.

---

# Restricciones

Modo implementación técnica.

NO realizar:

- cambios funcionales extensos;
- refactorizaciones grandes;
- migraciones;
- publicación de paquetes;
- cambios en consumidores;
- commits.

Modificar únicamente:

- packages/contracts
- packages/core-client
- packages/universal-adapter
- packages/consumer-registry
- packages/system-runtime

No modificar:

- One
- Legal
- Medical
- Business
- System AI

---

# FASE 1 — Implementación de Authorization Foundation

## 1. Authorization Contracts

### AuthorizationRequest

```typescript
export interface AuthorizationRequest {
  consumerId: string;
  consumerType: 'legal' | 'medical' | 'business' | 'One';
  capability: string;
  context: Record<string, unknown>;
  requestedAction: string;
}
```

### AuthorizationDecision

```typescript
export interface AuthorizationDecision {
  decision: 'allowed' | 'denied';
  reason: string;
  policyId?: string;
}
```

### PolicyEvaluation

```typescript
export interface PolicyEvaluation {
  policyId: string;
  result: 'allow' | 'deny';
  metadata: Record<string, unknown>;
}
```

### AuthorizationResult

```typescript
export interface AuthorizationResult {
  success: boolean;
  decision: 'allowed' | 'denied';
  reason: string;
  consumerId: string;
  capability: string;
  traceId: string;
  executedAt: string;
}
```

---

## FASE 2 — Capability Integration

### Regla definida:

```
Capability ──→ Authorization ──→ Decision
```

- **Capability**: define qué se puede solicitar (`available: boolean` en contracts)
- **Authorization**: define si se debe permitir (evaluación de políticas)
- **Decision**: resultado final (allow/denied)

### Implementación:

- `Capability.available` → entrada para `PolicyEvaluation`
- `PolicyEvaluation.result` → salida para `AuthorizationDecision`
- `AuthorizationDecision.decision` → entrada para `Execution flow` (solo si `allowed`)

---

## FASE 3 — Context Integration

### Contexto de autorización:

```
Identity + Workspace + License + Context = Authorization Input
```

### Componentes sin lógica vertical:

- **Identity**: identityId, consumerType (legal/medical/business/One) — definidos en contracts/types/identity.ts
- **Workspace**: workspaceId, workspaceType (development/production/staging/testing) — definidos en contracts/types/workspace.ts
- **License**: licenseType (open/pro/enterprise/custom), licenseStatus (active/expired/trial/suspended) — definidos en Licensing Foundation (SYSTEM-G3)
- **Contexto**: userId, organizationId, workspaceId, capabilities solicitadas — definidos en contracts/src/index.ts y universal-adapter/src/adapter.ts

### Sin crear lógica vertical:

- Todos los componentes son reutilizables por cualquier consumidor
- Business/Medical/Legal/One/System AI reciben el mismo Input Structure
- Lógica vertical permanece en consumidores, no en Core authorization foundation

---

## FASE 4 — Universal Adapter Update

### Flujo actualizado:

```
Consumer
    ↓
Universal Adapter
    ↓
Authorization Foundation  ← NUEVA capa
    ↓
Decision
    ↓
Execution flow (fail-safe behavior)
```

### Implementación:

- `checkAuthorization` actualizado para incluir foundation stage detection
- `foundationStage` detection: `true` → decisión informada; `false` → deny con reason informativo (no bloqueo total)
- `AuthorizationDecision` integrado en `executeCapability` flow
- `fail-closed` maintained durante transición, pero con reason informativo

---

## FASE 4 — Tests

### Tests obligatorios:

- `allowed authorization` — caso de éxito
- `denied authorization` — caso de fallo-closed
- `missing capability` — capability unavailable
- `invalid context` — contexto inválido/ausente
- `unknown consumer` — consumer no registrado

### Ejecutar:

```bash
typecheck
build
tests
```

### Validación:

- typecheck: pass
- build: pass
- tests: pass — 5 test cases mínimamente cubiertos

---

# Validación final

Confirmar:

✅ Authorization Foundation funcional
✅ Capability integrado
✅ Context integrado
✅ Adapter actualizado
✅ Consumidores intactos
✅ Core preparado para Licensing

NO iniciar RC-3 Licensing hasta aprobación explícita.

---