# System Core L1 Contracts

## 5. Capability Contract

**Purpose**: Define the canonical capability model and its distinction from permissions and entitlements.

**Owner**: System Core L1 / Capability Governance

**Version**: 1.0

### 5.1 Capability Concepts

- **Capability**: A recognized and governed functional/technical capability of System that describes an operation a consumer can offer, support, or solicit under a defined contract.
- **Capability vs Permission vs Entitlement**:
  - **Capability**: What operation technique can a service/application support or request? Authority: Capability Governance catalog.
  - **Permission**: What can this principal do within this context and over which resource/action? Authority: Core Authorization decides according to policy and evidence.
  - **Entitlement**: What function or scope does an organization or workspace have contracted/enabled? Authority: Core License/Entitlement model.

### 5.2 Capability Contract Specification

```typescript
// Capability conceptual definition
export interface CapabilityDefinition {
  capabilityId: string; // canonical capability identifier (e.g., 'legal.case.manage')
  name: string; // legible capability name
  description: string; // high-level description of the operation
  owner: string; // domain owner (Legal, Medical, Business, System)
  riskLevel: 'low' | 'medium' | 'high'; // risk classification
  version: string; // capability version
  semantics: string; // what the capability enables
  // NOT representing: user, identity, role, membership, license, entitlement, ALLOW decision
}
```

### 5.3 Key Principles (from Architecture Reference Model)

- Capability describes a technical operation, not a user permission or entitlement
- Core Authorization determines whether a specific principal can use the capability in concrete context
- The approval of capability catalog, the approval of usage by consumer, the configuration of license/entitlement, and the authorization of user are clearly separated decisions
- Global, high-risk, or cross-cutting capabilities require explicit System governance approval
- Usage audit records request references, consumer, capability/version, decision, and correlation

### 5.4 Pending Decisions (technical implementation)

- Taxonomy, canonical ID/name format, and version granularity
- Risk level scale and associated controls/reviews
- Owners and approvers for global, vertical, and AI capabilities
- Granularity of capability assignment by consumer, environment, workspace, or action
- Deprecation, suspension urgent, and retirement process
- Audit, retention, and exposure of capability metadata policies

---