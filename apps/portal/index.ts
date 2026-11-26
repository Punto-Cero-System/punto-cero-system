# Portal - Panel de Administración del Ecosistema

**Purpose**: Official administrative portal for the Punto Cero System ecosystem. Must visualize only consumers, capabilities, adapters, runtime, context, organizations, and workspaces. No specific business logic of Legal, Medical, Business, or One.

**Owner**: System

**Version**: 1.0

## 1. Purpose

The Portal is the official administrative portal for managing and visualizing the Punto Cero System ecosystem. It provides read-only/administrative visualization without implementing vertical-specific business rules.

## 2. Portal Visualization Scope (Mandatory)

The Portal MUST ONLY visualize:

- **Consumers**: Registered applications, services, and systems integrating with Punto Cero System
- **Capabilities**: Declared and approved capabilities across the ecosystem
- **Adapters**: Universal Adapter Layer and vertical adapters status
- **Runtime**: System runtime status and component health
- **Contexto**: Authorized context scopes and minimization
- **Organizations**: Organizational structure under Core L1 authority
- **Workspaces**: Workspace assignments and resolutions per Core L1 rules

## 2. Portal Restrictions (Mandatory)

The Portal MUST NOT visualize or contain:

- Specific business rules of Legal, Medical, Business, or One
- Case details, patient records, commercial transactions, or domain-specific data
- Vertical-specific workflows or processes
- Implementation details of any component (technical internals)
- Transport protocols or formats
- Cryptographic algorithms or key material
- Concrete log data or raw event payloads
- Distributed tracing data in technical formats
- Metric values in concrete units
- Monitoring dashboard configurations
- Tool-specific data (OpenTelemetry, Prometheus, Grafana, etc.)
- Infrastructure state (Kubernetes, Docker, cloud resources)
- Biometric or authentication credential details
- Technical debt or implementation defects
- Vendor-specific or provider-specific data
- Any data that would violate domain isolation principles

## 3. Portal Operations (Conceptual)

- `listConsumers(filters)`: List consumers with optional filters (status, type, owner)
- `listCapabilities(filters)`: List capabilities with optional filters (owner, type, risk level)
- `listAdapters(status)`: List adapter status (active, suspended, deprecated)
- `listRuntimeHealth()`: Get runtime component health status
- `getAuthorizedContextSummary()`: Summary of authorized context scopes
- `listOrganizations()`: List organizations under Core L1 authority
- `listWorkspaces(filters)`: List workspaces with optional filters (organization, status)
- `searchConsumers(query)`: Search consumers by name, type, or other authorized attributes
- `getConsumerDetails(consumerId)`: Get detailed consumer information (eligibility only)

## 4. Dependency Relationships

- Consumes contract and status information from `packages/contracts/`
- Consumes consumer status from `packages/consumer-registry/`
- Consumes capability information from `packages/contracts/` (capability-contract.md)
- Reads context scope from `packages/context-engine/`
- Uses authorized context visualization boundaries from Security Contract
- Provides administrative view for operators and governance personnel
- Does NOT depend on Legal, Medical, Business, or One business implementations
- Does NOT implement or display vertical-specific business data

## 5. Key Principles (from Architecture Reference Model)

- Visualization is governed by Core L1 authority and approved contracts
- No specific business rules of verticals are displayed or implied
- All data shown must be authorized and within governance boundaries
- Consumer and capability data reflects registered/approved state only
- Context and organizational data reflects Core L1-authorized state
- Portal is administrative only; no operational business decisions are made here
- Portal respects domain isolation: data from one domain is not mixed with another without explicit Core contract
- All visualization respects context minimization and authorization boundaries