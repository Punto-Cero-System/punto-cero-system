# System Core L1 Contracts

## 2. Session Contract

**Purpose**: Define the session lifecycle and management model under Core L1 authority.

**Owner**: System Core L1

**Version**: 1.0

### 2.1 Session Concepts

- **Session**: The authoritative connection state linking a principal to the Punto Cero ecosystem, managed by Core L1.
- **Universal Session**: The single session that spans all Punto Cero products/domain, established through the Universal Access Layer and governed by Core L1.
- **Session Boundaries**: The scope of session validity, including organization, workspace, consumer, and capability restrictions.

### 2.2 Session Contract Specification

```typescript
// Session concept (conceptual, not implementation)
export interface SessionState {
  id: string; // Core-issued session identifier
  principal: string; // authenticated principal reference
  organization: string; // authorized organization reference
  workspace: string; // authorized workspace reference
  consumer: string; // registered consumer reference
  capabilities: string[]; // approved capabilities for this session
  issuedAt: date; // session issuance timestamp
  expiresAt: date; // session expiration timestamp
  valid: boolean; // session validity status
  revoked: boolean; // session revocation status
}
```

### 2.3 Key Principles (from Architecture Reference Model)

- Core L1 manages the session lifecycle: creation, validation, expiration, and revocation
- Universal Access Layer creates/validates sessions; Core L1 authorizes
- Session must fail closed when Core is unavailable, session is invalid, or authorization evidence is incomplete
- Workspace selection follows Core-approved deterministic rule and stored preference
- Session reference alone does not demonstrate authorization

### 2.4 Pending Decisions (technical implementation)

- Session expiration, renewal, and revalidation frequency
- Signature mechanisms, keys, verification, and cryptographic binding
- Transport between Access Layer, Core, and session storage
- Revocation and distributed invalidation latency objectives

---