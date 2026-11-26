# SYSTEM-RC-2 — AUTHORIZATION FOUNDATION IMPLEMENTATION

## FASE 1 — Implementación de Authorization Contracts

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