# System Core L1 Contracts

## 4. Context Contract

**Purpose**: Define the authorized context envelope model produced and controlled by Core L1.

**Owner**: System Core L1

**Version**: 1.0

### 4.1 Context Concepts

- **ContextEnvelope**: The conceptual model of the authorized context that Core L1 can deliver to a consumer for a request and delimited purpose. Not a DTO, database schema, token, grant, or serialization definition.
- **Context Minimization**: Only the minimum context required for a specific operation is produced and released.
- **Context Binding**: Context is limited to principal, consumer, purpose, organization/workspace, capability/action, and validity as established by Core.

### 4.2 Context Contract Specification

```typescript
// Context envelope conceptual fields
export interface ContextEnvelope {
  contextId: string; // opaque reference for correlating context during lifecycle (not an access credential)
  userReference: string; // canonical reference of authenticated principal or approved service/agent principal
  organizationReference: string; // reference to organization whose context Core has resolved
  workspaceReference: string; // reference to workspace Core has authorized operating in (reference alone does not demonstrate authorization)
  consumerReference: string; // registered consumer to which context is dedicated (context cannot be freely reused by another consumer)
  capabilities: string[]; // approved and relevant capabilities for the request within scope and validity established by Core
  permissions: string[]; // minimal permission/decision references that Core authorizes to reveal for the operation
  entitlements: string[]; // references to licensed scope and entitlements authorized for revelation
}
```

### 4.3 Key Principles (from Architecture Reference Model)

- Core L1 is the sole authority for resolving and producing authorized context
- Only the minimum context required for a specific operation is produced and released
- Context is bound to principal, consumer, purpose, organization/workspace, capability/action, and validity
- Prohibit crossing between organizations, workspaces, and verticals unless specific contract and explicit Core authorization permit it
- Adapters and System AI do not receive credentials or vertical database paths

### 4.4 Pending Decisions (technical implementation)

- Final format and mandatory/optional fields of ContextEnvelope
- Serialization, canonicalization, and schema validation
- Absolute/inactive expiration, renewal, and revalidation frequency
- Context signing, keys, verification, anti-replay, and cryptographic binding
- Transport between Core, Adapter, and consumers
- Contract versioning and compatibility/deprecation rules
- Revocation and distributed invalidation and target latency
- Granularity of permissions/context and minimum references exposable to each consumer
- Audit policy, minimization, retention, and registry access
- Protocol for requesting specific vertical data and when human confirmation for AI-mediated actions is required

---