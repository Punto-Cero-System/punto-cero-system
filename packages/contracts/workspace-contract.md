# System Core L1 Contracts

## 7. Workspace Contract

**Purpose**: Define the workspace resolution and authorization model under Core L1.

**Owner**: System Core L1

**Version**: 1.0

### 7.1 Workspace Concepts

- **Workspace**: A bounded authorization context within an organization, determined by Core L1 through deterministic rules.
- **Workspace Resolution**: The process by which Core L1 resolves which workspace a principal may operate in, based on deterministic rules and stored preferences.
- **Workspace Isolation**: Each workspace provides logical isolation of tenancy, licensing, and permissions.

### 7.2 Workspace Contract Specification

```typescript
// Workspace conceptual model
export interface WorkspaceReference {
  workspaceId: string; // canonical workspace identifier
  organizationReference: string; // owning organization
  name: string; // legible workspace name
  purpose: string; // authorized purpose for the workspace
  capabilities: string[]; // capabilities authorized for this workspace
  consumers: string[]; // registered consumers in this workspace
  memberships: string[]; // membership references within this workspace
  entitlements: string[]; // entitlements applicable to this workspace
  status: 'active' | 'suspended' | 'deprecated' | 'retired';
  determinedBy: 'deterministic-rules' | 'stored-preference';
  validity: { // validity period
    startedAt: date;
    expiresAt?: date;
  };
}
```

### 7.3 Key Principles (from Architecture Reference Model)

- Core L1 resolves workspaces according to deterministic rules and stored preferences
- A workspace is never selected arbitrarily
- The workspace reference alone does not demonstrate authorization
- Multiple workspaces may be authorized via explicit Core rules and preference handling
- Workspaces belong to organizations and are assigned deterministically

### 7.4 Pending Decisions (technical implementation)

- Organization provider and organization membership with onboarding/roles scoped
- Workspace provider, workspace membership, isolation, and tenant partition mapping
- Organization license and workspace entitlement connection
- Consumer assignment by workspace and capability catalog/versioning

---