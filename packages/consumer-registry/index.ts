# Consumer Registry - Registro Oficial de Consumers

**Purpose**: Implement the official registry of consumers. Allows registration, discovery, versioning, validation, state management, and metadata. Does NOT authorize users. Does NOT manage sessions.

**Owner**: System / System Core L1

**Version**: 1.0

## 1. Purpose

The Consumer Registry is the governed catalog of applications, services, and systems that integrate with Punto Cero System contracts/capabilities. It provides integration eligibility identity but does not perform human authorization decisions.

## 2. Consumer Registry Concepts

### 2.1 Consumer Definition (from Architecture Reference Model)

- **Consumer**: Represents a registered application, service, or system that integrates with Punto Cero System contracts/capabilities. Has a separate application identity from human identities.
- **Consumer does NOT represent**: human user, final client, organization client, employee, membership, role, license, or workspace.

### 2.2 Consumer Attributes (Conceptual)

- `consumer_id`: stable and unique reference in System
- `name`: legible name of the system/application
- `type`: category (web_application, service, runtime, ai_system). Vocabulary requires System governance.
- `owner`: team or entity responsible for lifecycle and operational contact
- `status`: governed state (proposed, active, suspended, deprecated, retired)
- `approved_adapter`: reference to the approved adapter and contract version
- `declared_capabilities`: capabilities the consumer declares and has approval for
- `scopes_and_data_required`: scopes and data the consumer requires for its operation

## 3. Registry Operations

### 3.1 Registration

- The owning team presents: purpose, scope, environment, application identity, adapter, contracts/versions, technical capabilities, required scopes/data, dependencies, and responsible contact
- System reviews architecture, security, privacy, isolation, authorization, versioning, and operational strategy
- Only explicit System approval allows activating the consumer. A consumer cannot auto-approve or activate production by completing a form/registry
- Registration approval, contract approval, and user authorization are distinct decisions

### 3.2 Discovery

- Look up consumer by consumer_id
- List consumers by type, status, or owner
- Verify consumer is active (not suspended/deprecated/retired)
- Check consumer's approved adapter and contract version

### 3.3 Versioning

- Each consumer registration has a version
- Changes include: new adapter version, new capability declarations, status changes
- Incompatible changes require migration plan and communication to owners
- Deprecation establishes period, successor version, migration actions, and deadline
- Retiring a consumer disables integration and removes registry eligibility

### 3.4 Validation

- Verify consumer exists and is active
- Check consumer has approved adapter and contract version
- Validate declared capabilities against Capability Contract
- Confirm consumer is not suspended or deprecated for the requested operation

### 3.5 State Management

- **proposed**: Initial state; consumer not yet approved for production
- **active**: Consumer approved and operational
- **suspended**: Consumer does not initiate new operations mediated; session/credential revocation follows Core policies
- **deprecated**: Consumer has a deprecation period with successor version and migration actions
- **retired**: Integration disabled; registry eligibility removed; audit/data retention/elimination follows applicable policies

## 3. Key Principles (from Architecture Reference Model)

- Consumer Registry provides integration eligibility identity; it does NOT perform authorization human decisions
- Core L1 maintains identity and human access authority, as well as the final authorization decision for every operation
- Registration is not human authorization
- The registry responds "¿qué integración está aprobada?", not "¿qué puede hacer este usuario?"
- A suspended consumer does not initiate new operations mediated; session, credential, or related assignment revocation follows Core policies
- Deprecation establishes a period, successor version, migration actions, and deadline
- Retiring a consumer disables the integration and removes registry eligibility. Audit/data retention/elimination follows applicable policies, not the registry state

## 4. Dependency Relationships

- Core authority: all consumer states and approvals ultimately from Core L1
- Consumes contracts from `packages/contracts/` (consumer-contract.md, capability-contract.md)
- Provides consumer identification services to `packages/universal-adapter/`, `Core Authorization/`, and `apps/gateway/`
- Core Authorization makes final authorization decisions; the registry only provides eligibility
- Does NOT manage sessions (session management is Core L1 / Universal Access Layer responsibility)
- Does NOT authorize users (authorization is Core L1 responsibility)

## 4. Operations (Conceptual, no business logic)

- registerConsumer(registration: ConsumerRegistration): boolean - registers new consumer
- discoverConsumer(consumerId: string): ConsumerRegistration - looks up consumer by ID
- listConsumers(filters: Filter): ConsumerRegistration[] - lists consumers matching filters
- validateConsumer(consumerId: string): boolean - validates consumer is active and approved
- updateConsumerStatus(consumerId: string, status: Status): boolean - updates consumer state
- suspendConsumer(consumerId: string): boolean - suspends a consumer
- deprecateConsumer(consumerId: string, successorVersion: string): boolean - marks consumer as deprecated
- retireConsumer(consumerId: string): boolean - retires a consumer