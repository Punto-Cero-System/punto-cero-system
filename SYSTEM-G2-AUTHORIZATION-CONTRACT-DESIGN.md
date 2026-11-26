# SYSTEM-G2 — AUTHORIZATION FOUNDATION DESIGN AUDIT

## FASE 2 — Diseño Authorization Contract v1.0

### AuthorizationRequest

```typescript
export interface AuthorizationRequest {
  identityId: string;
  consumerType: 'legal' | 'medical' | 'business' | 'One';
  capability: string;
  context: Record<string, unknown>;
  requestedBy?: string;
  timestamp: string;
}
```

### PolicyEvaluation

```typescript
export interface PolicyEvaluation {
  policyId: string;
  consumerType: 'legal' | 'medical' | 'business' | 'One';
  capability: string;
  context: Record<string, unknown>;
  rulesApplied: string[];
  decisionPreview?: 'allow' | 'deny';
}
```

### AuthorizationDecision

```typescript
export interface AuthorizationDecision {
  decision: 'allowed' | 'denied';
  reason: string;
  consumerId: string;
  capability: string;
  contextEnriched: boolean;
  foundationStage: boolean;
  policyId?: string;
  decisionTimestamp: string;
}
```

### AuthorizationResult

```typescript
export interface AuthorizationResult {
  success: boolean;
  authorization: AuthorizationDecision;
  consumerId: string;
  capability: string;
  traceId: string;
  executedAt: string;
  executionPath: string;
}
```