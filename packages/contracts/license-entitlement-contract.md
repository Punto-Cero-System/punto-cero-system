# System Core L1 Contracts

## 6. License and Entitlement Contract

**Purpose**: Define the organization license and workspace entitlement model under Core L1 authority.

**Owner**: System Core L1

**Version**: 1.0

### 6.1 License and Entitlement Concepts

- **Organization License**: Commercial scope enabling entity, owned by Core L1. Enables commercial scope within the ecosystem.
- **Workspace Entitlement**: A portion of the organization license assigned to a specific workspace, also under Core L1 authority.
- **Chain of Authority**: Organization License → Workspace Entitlement → Consumer Capability, all under Core governance.

### 6.2 License and Entitlement Contract Specification

```typescript
// License and entitlement conceptual model
export interface OrganizationLicense {
  licenseId: string; // canonical license identifier
  organizationReference: string; // reference to organization
  commercialScope: string; // enabled commercial scope
  status: 'active' | 'suspended' | 'deprecated' | 'retired';
  assignedWorkspaces: string[]; // workspaces this license is assigned to
  conditions: string[]; // any license conditions
}

export interface WorkspaceEntitlement {
  entitlementId: string; // canonical entitlement identifier
  licenseReference: string; // reference to parent organization license
  workspaceReference: string; // authorized workspace
  assignedCapabilities: string[]; // capabilities enabled for this workspace
  consumerAssignments: string[]; // consumers assigned to this workspace
  quotaLimits?: string[]; // any quota limitations
  status: 'active' | 'suspended' | 'deprecated' | 'retired';
}
```

### 6.3 Key Principles (from Architecture Reference Model)

- Core L1 owns organization licenses and workspace entitlements
- An organization license enables commercial scope; workspace entitlements assign a portion of that scope
- Consumer capabilities are declared within the scope and validity established by Core
- The chain is: Organization License → Workspace Entitlement → Consumer Capability, all under Core governance
- License and entitlement references are scoped to the organization-workspace-consumer chain; they do not grant global access

### 6.4 Pending Decisions (technical implementation)

- License plan actual association to consumerId and in-memory definition
- Organization, membership and workspace providers persistence
- License Provider, Entitlement Provider and quota/revocation policy
- Consumer assignment persistence by workspace and catalog/versioning of capabilities

---