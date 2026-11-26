# System Core L1 Contracts

## 10. Adapter Contract

**Purpose**: Define the Universal Adapter Layer integration contract and mediated capabilities/context delivery.

**Owner**: System Core L1

**Version**: 1.0

### 10.1 Adapter Concepts

- **Universal Adapter Layer**: The shared integration boundary between System-governed capabilities/runtime and registered consumers. It translates and mediates approved contracts, authorized context, and capability requests.
- **Adapter Responsibilities**: Contract translation and mediation, authorized context delivery, controlled capability mediation, version compatibility, traceability and audit correlation.

### 10.2 Adapter Contract Specification

```typescript
// Adapter conceptual operations (not API endpoints)
export interface AdapterMediationResult {
  consumerValidated: boolean; // consumer registration validation
  contractValidated: boolean; // contract version and compatibility validation
  authorizationEvidenceValidated: boolean; // authorization evidence validation
  workspaceBindingValidated: boolean; // workspace binding validation
  scopeValidated: boolean; // scope validation
  validityValidated: boolean; // evidence validity validation
  context: string; // authorized context translated/delivered (scoped, minimized)
  capabilities: string[]; // authorized capabilities mediated (declared + Core-enabled)
  traceContext: string; // audit correlation context
  errors: string[]; // any validation errors (failure-closed: none = success)
}

// Adapter must NOT:
// - Authenticate users
// - Create global identity
// - Manage the universal session
// - Decide permissions
// - Create or expand context beyond Core authorization
// - Expose capabilities beyond Core-enabled scope
// - Absorb vertical adapters or vertical domain logic
//
export interface AdapterRestrictions {
  cannotAuthenticate: boolean;
  cannotCreateGlobalIdentity: boolean;
  cannotManageSession: boolean;
  cannotDecidePermissions: boolean;
  cannotExpandContext: boolean;
  cannotExposeCapabilitiesBeyondCore: boolean;
  cannotAbsorbVerticalAdapters: boolean;
  cannotReplaceCore: boolean;
}
```

### 10.3 Key Principles (from Architecture Reference Model)

- Universal Adapter Layer delivers only context that Core has authorized; context must be scoped, minimized, versioned, and bounded by validity
- Universal Adapter Layer exposes or mediates only capabilities declared by a registered consumer and enabled by Core policy, license, entitlement, workspace assignment, and authorization
- System AI receives only approved context/capabilities through a governed interface; never queries vertical stores directly
- No shared databases: System, consumers, and System AI do not gain direct database access to one another
- No duplicated global identity: Core owns canonical identity; consumers may maintain local profiles only when explicitly mapped
- No Core bypass: Consumer registration, routes, adapter handshakes, local caches, or AI output do not bypass Core authorization
- Least privilege: Context is minimized and scoped to the consumer, workspace, capability/action, and purpose authorized by Core
- Integrity and expiry: Authorization evidence and context are bound to the intended request/consumer/scope and validity window
- Isolation: Cross-organization, cross-workspace, or cross-consumer access requires explicit Core authorization and a contract permitting that exact flow
- Auditability: Integration exchanges retain request correlation and decision references under approved audit policy

### 10.4 Pending Decisions (technical implementation)

- Final schemas and wire formats for shared contracts
- Final transport/protocol between Core, Adapter, consumers, and external systems
- Context and authorization evidence signing, key management, and anti-replay details
- Contract, adapter, capability, and context version policies
- Deployment topology, environments, operations, availability, and rollout strategy
- System approval roles, review criteria, and governance workflow for consumers/adapters/capabilities
- Advanced observability, audit retention, and privacy controls
- Context expiration, renewal, revocation propagation, and invalidation objectives
- Per-consumer capability assignment and approval granularity
- Human confirmation and retention requirements for particular System AI use cases

---