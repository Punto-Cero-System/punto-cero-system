# System Core L1 Contracts

## 1. Identity Contract

**Purpose**: Define the canonical identity model and resolution authority.

**Owner**: System Core L1

**Version**: 1.0

### 1.1 Identity Concepts

- **CanonicalIdentity**: The single authoritative identity reference for a principal within the Punto Cero ecosystem. Owned and resolved by Core L1.
- **Principal**: An external authenticated subject that Core L1 resolves to a CanonicalIdentity.
- **Identity Resolution**: The process by which Core L1 maps an authenticated external principal to its canonical internal reference.

### 1.2 Identity Contract Specification

```typescript
// Identifier types (conceptual, not implementation)
export type CanonicalIdentity = string; // opaque reference owned by Core L1
export type Principal = string; // external authenticated subject

// Identity resolution result
export interface IdentityResolutionResult {
  canonicalId: CanonicalIdentity;
  organizationReference: string; // reference to organization
  workspaceReference: string; // reference to authorized workspace
  memberships: string[]; // membership references
}
```

### 1.3 Key Principles (from Architecture Reference Model)

- Core L1 is the unique authority for canonical identity resolution
- No consumer, adapter, or vertical may independently resolve or transform identity
- All identity references must be Core-owned canonical references
- Local or inferred identities are not valid beyond the component that owns them

### 1.4 Pending Decisions (technical implementation)

- Canonical ID format and granularity
- Identity provider/authenticator real mapping
- Organization and membership providers persistence
- Technical tenancy decision and cardinalities

---