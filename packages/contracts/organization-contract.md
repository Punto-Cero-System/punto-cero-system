# System Core L1 Contracts

## 8. Organization Contract

**Purpose**: Define the organization model and ownership under Core L1 authority.

**Owner**: System Core L1

**Version**: 1.0

### 8.1 Organization Concepts

- **Organization**: The logical root of tenancy, isolation, and licensing within the Punto Cero ecosystem. Core L1 is the root logical entity.
- **Organization vs Tenant**: Organization is the logical root; Tenant may be a technical reference partition managed by Core (optional, not a parallel business entity).
- **Organization Ownership**: Each organization retains control of its domain data, rules, and workflows. Core does not own vertical-specific models, rules, workflows, or data.

### 8.2 Organization Contract Specification

```typescript
// Organization conceptual model
export interface OrganizationReference {
  organizationId: string; // canonical organization identifier
  name: string; // legible organization name
  description: string; // organization description
  type: 'legal' | 'medical' | 'business' | 'other'; // organization category
  ownerTeam: string; // team or entity responsible for lifecycle
  status: 'active' | 'suspended' | 'deprecated' | 'retired';
  licenses: string[]; // licensed capabilities/scopes
  workspaces: string[]; // authorized workspaces
  memberships: string[]; // membership references
  createdAt: date; // organization creation timestamp
}
```

### 8.3 Key Principles (from Architecture Reference Model)

- Organization is the logical root of aislamiento and titular de licencia
- Tenant deja de ser una entidad de negocio paralela. Si infraestructura lo requiere, queda como referencia técnica de partición administrada por Core.
- Legal, Medical y Business conservan sus dominios especializados de igual forma
- System puede registrar consumidores, definir mecanismos de integración y hacer cumplir políticas transversales. Eso no le transfiere la propiedad del dominio consumidor.
- Decisiones de negocio y procesos de dominio pertenecen al producto propietario, aunque este consuma contratos de System.

### 8.4 Pending Decisions (technical implementation)

- Identity Provider/authenticator real y mapeo issuer-subject
- Organization, membership y Workspace Providers persistentes
- Decision de tenancy física, aunque Organization ya es la raíz lógica propuesta
- License Provider, Entitlement Provider y política de cuotas/revocación

---