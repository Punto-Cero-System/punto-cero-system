# System Core L1 Contracts

## 3. Authorization Contract

**Purpose**: Define the explicit authorization model and ALLOW/DENY decision authority under Core L1.

**Owner**: System Core L1

**Version**: 1.0

### 3.1 Authorization Concepts

- **Authorization Decision**: The explicit ALLOW or DENY determination by Core L1 for a principal performing an action in a given context.
- **Explicit Authorization**: Authorization is granted explicitly by Core for a specific principal, consumer, workspace, capability, action, purpose, and scope. Implicit access is not allowed under any circumstance.
- **Fail Closed**: Any missing, expired, incompatible, or invalid evidence causes denial. Core unavailability results in denial by default.

### 3.2 Authorization Contract Specification

```typescript
// Authorization decision result (conceptual)
export interface AuthorizationDecision {
  decision: 'ALLOW' | 'DENY';
  principal: string; // authenticated principal reference
  reason: string; // evaluation rationale
  evidence: string[]; // referenced evidence considered
  executionGrant?: string; // optional Core-issued execution grant
  conditions?: string[]; // any conditions attached to the allowance
}
```

### 3.3 Key Principles (from Architecture Reference Model)

- Core L1 is the final authority for whether a principal may perform an action in a given context
- Core evaluates: identity, organization, workspace, membership, license, entitlement, capability, action, scope, purpose, and applicable policy
- Core never grants access implicitly
- Core fails closed when evidence is missing, expired, incompatible, or Core is unavailable
- Authorization results and execution grants are produced when approved

### 3.4 Pending Decisions (technical implementation)

- Concrete API routes, request/response envelopes, and error codes
- Cryptographic signing, verification, anti-replay, and evidence binding
- Context expiration, renewal, revocation propagation, and invalidation latency
- Event schema, delivery, and retention policy details

---