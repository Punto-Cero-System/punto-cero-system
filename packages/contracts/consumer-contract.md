# System Core L1 Contracts

## 9. Consumer Contract

**Purpose**: Define the registered consumer model and integration eligibility under System governance.

**Owner**: System / System Core L1

**Version**: 1.0

### 9.1 Consumer Concepts

- **Consumer**: A registered application, service, or system that integrates with Punto Cero System contracts/capabilities. It has a separate application identity from the human identities that use it.
- **Consumer vs Human Identity**: A consumer does NOT represent a human user, a final client, an organization client, or an employee. It does NOT represent a membership, role, license, or workspace.

### 9.2 Consumer Contract Specification

```typescript
// Consumer conceptual model
export interface ConsumerRegistration {
  consumerId: string; // stable and unique reference in System
  name: string; // legible name of the system/application
  type: 'web_application' | 'service' | 'runtime' | 'ai_system'; // category (vocabulary requires System governance)
  owner: string; // team or entity responsible for lifecycle and operational contact
  status: 'proposed' | 'active' | 'suspended' | 'deprecated' | 'retired'; // governed state
  approvedAdapter: string; // reference to the approved adapter and contract version
  declaredCapabilities: string[]; // capabilities the consumer declares and has approval for
  scopesAndDataRequired: string[]; // scopes and data the consumer requires for its operation
  registrationPurpose: string; // purpose of the registration
  registrationScope: string; // scope of the registration
}
```

### 9.3 Key Principles (from Architecture Reference Model)

- Consumer Registry provides integration eligibility identity; it does NOT perform authorization human decisions
- Core L1 maintains identity and human access authority, as well as the final authorization decision for every operation
- Registration approval, contract approval, and user authorization are distinct decisions
- A suspended consumer does not initiate new operations mediated; session, credential, or related assignment revocation follows Core policies
- Deprecation establishes a period, successor version, migration actions, and deadline
- Retiring a consumer disables the integration and removes registry eligibility

### 9.4 Pending Decisions (technical implementation)

- Definitive taxonomy of types and states of consumer
- Process and roles of approval for development, staging and production
- If capabilities are approved by consumer, global, environment, workspace/assignment or other granularity
- Protocol of application/workload identity and credential rotation/revocation
- Rules of coexistence, support, deprecation and version coexistence
- Operational owner and audit policy, availability and recovery policy

---