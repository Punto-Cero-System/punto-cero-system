# SYSTEM INTEGRATION GOVERNANCE CONTRACT v1.0

**Status:** Master architectural contract consolidating approved System integration boundaries. It does not certify implementation or production readiness.
**Owner:** System / System Core L1
**Version:** 1.0
**Scope:** Punto Cero System consumers, verticals, adapters, external systems, and System AI.

## 1. Purpose

This contract defines the official integration governance model for connecting consumers to Punto Cero System without weakening or duplicating the authority of System Core L1.

It is the architectural reference for:

- new verticals and consumers;
- new consumer or vertical adapters;
- external system integrations;
- System AI and other non-human or service consumers.

This document consolidates the boundaries and responsibilities defined by the Universal Access, Universal Adapter, Consumer Registry, Capability Governance, and Context Governance contracts. It does not create a new runtime, service, API, identity authority, authorization mechanism, or integration protocol.

The governing principle is:

> System Core L1 gobierna. Los consumidores integran. Los adapters conectan. Las verticales operan. System AI razona dentro de límites autorizados.

## 2. Integration Architecture Position

```text
Usuario o principal
        |
        v
Universal Access Layer
        |
        v
System Core L1
   |         |            |                 |
   v         v            v                 v
Identity  Authorization  Capability       Context
                         Governance       Governance
        \         |          |             /
         \        v          v            /
          +---- Consumer Registry -------+
                       |
                       v
             Universal Adapter Layer
                       |
          +------------+------------+----------------+----------------+
          |                         |                |                |
          v                         v                v                v
       Legal                     Medical          Business         System AI
```

This is a logical responsibility diagram, not a required sequence of independent services or network calls. Identity, authorization, workspace, capability, license, entitlement, and context are governed by Core. Consumer Registry describes approved integrations; Capability Governance governs the capability catalog; Context Governance controls what Core authorizes for delivery. Universal Adapter mediates the approved contract exchange.

One remains the commercial experience within the System entry. It consumes System capabilities under the same governance and does not create an independent global identity authority.

### Layer responsibilities

- **Universal Access Layer:** starts authentication, resolves the canonical principal, manages the access/session flow, and requests Core authorization. It does not manage consumer integrations, translate vertical data, or govern the capability catalog.
- **System Core L1:** owns canonical identity, sessions, workspaces, authorization, capabilities, licenses, entitlements, and authorized context. It is the sole authority for the global access decision and context it produces.
- **Consumer Registry:** identifies governed applications/services and their approved adapters, contracts, versions, and declared capabilities. Registration is not human authorization.
- **Capability Governance:** governs capability meaning, ownership, approval, lifecycle, risk classification, and versioning. A capability is not a permission or entitlement.
- **Context Governance:** limits and governs the context Core resolves and emits for a particular principal, consumer, purpose, operation, and validity period.
- **Universal Adapter Layer:** translates/validates approved contracts and transports Core-authorized context/evidence to the intended consumer. It does not make access decisions.
- **Consumers and verticals:** operate their own product/domain logic and data within their ownership, the approved contract, and Core-authorized limits.
- **System AI:** reasons or assists as a registered consumer using only authorized context and approved capabilities; it is not an authority.

## 3. Core Integration Principles

The following are mandatory architectural principles:

1. **Core is the single authority.** Consumers and integration components cannot replace Core identity, context, capability, license, entitlement, or authorization decisions.
2. **No parallel global identities.** Consumers may keep product-local profiles or domain references where required, but they must not create another global identity or universal login authority.
3. **No independent vertical global authorization.** A vertical may apply additional domain restrictions, but it cannot grant or broaden global access beyond Core's decision.
4. **No custom gateway per vertical.** All consumers use the System-governed integration pattern. Product-specific entry points or consumer adapters do not become independent global identity/authorization gateways.
5. **No business logic in the shared Universal Adapter.** It handles integration, contract translation/validation, and transport. Consumer-domain rules and workflows remain in the consumer. A vertical adapter may map at the consumer boundary but must not absorb shared System policy or unrelated business domains.
6. **No direct vertical-to-vertical dependency.** Cross-consumer interactions require an explicit System-governed contract, allowed data scope, owner, and authorization.
7. **Every integration uses approved System contracts.** Consumers do not couple directly to Core internals, private System storage, or another consumer's private APIs/data.
8. **Registration is not permission.** Consumer approval, a declared capability, adapter validation, or successful authentication alone does not grant a user access.
9. **Fail closed.** Missing, invalid, expired, revoked, incompatible, or ambiguous authorization evidence does not produce success or permissive fallback.
10. **Authority is not transferred by transport.** A gateway, adapter, bridge, SDK, runtime, or AI model does not become an authority by carrying a request.

## 4. Consumer Onboarding Model

A new application or service is onboarded through System governance before it can use the integration boundary:

```text
Nueva aplicación o servicio
        |
        v
Consumer Registry
        |
        v
Validación contractual y de seguridad
        |
        v
Capabilities propuestas y aprobadas
        |
        v
Adapter y versiones de contrato registrados
        |
        v
Contexto limitado autorizado por Core
        |
        v
Operación del consumer
```

Conceptually, onboarding includes:

1. Identify the application/workload, owner, purpose, environments, and operational contact.
2. Register the consumer under System governance, including its adapter reference and proposed contract versions.
3. Review its security, isolation, data/context needs, authentication requirements, error behavior, audit/correlation, and lifecycle.
4. Review capability proposals and approve only the capabilities and versions appropriate for that consumer.
5. Approve the integration contract and compatible adapter/consumer versions.
6. Define what Core-authorized context may be delivered for each purpose and consumer.
7. Validate the integration and its positive, negative, isolation, and failure-closed behavior before declaring operational readiness.

A consumer or vertical cannot self-register or self-approve without System governance. Registration and contract/capability approval establish integration eligibility only; **registering a consumer does not grant human access**. Core Authorization must separately decide every protected operation against the actual principal and context.

## 5. Adapter Integration Model

An Adapter is a contractual integration boundary between System-governed capabilities/runtime and a registered consumer. Universal Adapter provides the shared integration pattern. A consumer-owned vertical adapter may map the approved contract to that consumer's internal interface.

### Adapter responsibilities

- Translate requests and responses between approved contracts without changing their authorization meaning.
- Transport only the context/evidence Core authorized for the target consumer and operation.
- Validate contract identity/version, required structure, bindings, and validity according to the approved contract.
- Preserve scope, correlation, and decision/error semantics.
- Reject unsupported contracts, invalid context, consumer mismatch, or missing/expired evidence.
- Maintain traceability under System audit rules while minimizing sensitive payload exposure.

### Adapter prohibitions

An Adapter must not:

- authenticate users or create universal identities/sessions;
- create user permissions, grant access, or change a Core `DENY` to `ALLOW`;
- create or modify capabilities, policies, licenses, or entitlements;
- interpret private Core policy or manufacture authorization evidence;
- broaden context, scopes, consumer assignments, or capabilities;
- access vertical databases directly or connect one vertical to another outside an approved contract;
- bypass Core because of local state, cache, route, handshake, or transport success;
- contain shared or vertical business workflows; those belong to the owning product.

Adapter validation is integration/integrity validation, not authorization. If Core or required evidence is unavailable, the Adapter fails closed.

## 6. Vertical Integration Rules

Every vertical owns its product, domain model, data, and domain workflows. System owns the cross-consumer integration contracts and global authorities.

### Legal

Legal receives canonical identity references, Legal-specific authorized context, and Legal capabilities only as permitted by Core and the approved contract.

Legal retains ownership of:

- cases and legal matters;
- files and legal documents;
- clients and legal processes;
- legal workflows and domain-specific rules.

Legal may impose additional legal-domain restrictions. It may not establish a parallel global login, canonical identity, or global authorization authority, or broaden Core's decision.

### Medical

Medical receives only Medical-specific context, capabilities, and data access approved for the principal, consumer, purpose, and workspace. It retains its clinical data, medical processes, and healthcare domain rules. It does not inherit or expose Legal/Business context by virtue of being in the same ecosystem.

### Business

Business receives only Business-specific authorized context and capabilities. It retains its commercial operations, enterprise workflows, and owned business data. It does not obtain access to Legal or Medical data without an explicit System-governed contract and Core authorization.

### General isolation rule

Each vertical is the owner of its domain; System is the owner of the integration boundary and global authorities. A consumer must not directly invoke another consumer's private API, code, or data store. Any cross-domain flow requires a specific, versioned contract and explicit authorization.

## 7. System AI Integration

System AI:

- is a registered consumer, not System Core or a second authorization authority;
- does not administer global users, identities, sessions, licenses, or permissions;
- does not authenticate on behalf of a user unless an explicitly approved access protocol applies;
- does not access Legal, Medical, or Business databases/APIs directly to discover or retrieve private information;
- does not bypass Core or use prompts/model output to infer or create access;
- receives only the context, capabilities, events, and information authorized for its principal, consumer, purpose, and scope;
- operates under approved contracts and audit/correlation rules.

Its role is to reason, assist, and automate within the context and capabilities Core authorizes. AI-initiated operations must be attributed to the appropriate human, service, or agent principal and pass through Core authorization. Human confirmation requirements, data retention, and purpose limits must be explicit where applicable.

## 8. Access and Identity Integration

Universal Access is the common user/workload access path:

```text
Authentication
      |
Canonical identity resolution by Core
      |
Session governed by Core
      |
Authorization request to Core
```

Universal Access Layer coordinates that flow. System Core L1 remains the authority for canonical identity, session validity, and the final authorization decision.

Legal, Medical, Business, One, System AI, and external consumers must not create a separate global login, canonical user identity, or global authorization system. A consumer may maintain product-local profile or domain records if needed, but those records do not become an independent identity authority and must map to the approved System principal where the contract requires it.

Authentication is not authorization. A valid session does not itself establish membership, workspace access, license, entitlement, or permission to perform an operation.

## 9. Capability Flow

```text
Capability catalog
        |
        v
Capability Governance
        |
        v
Consumer / capability approval
        |
        v
Approved adapter contract
        |
        v
Core-authorized context and decision
        |
        v
Adapter-mediated execution
```

**Capability ≠ Permission ≠ Entitlement.**

- **Capability:** the technical operation a consumer can support/request.
- **Permission:** what a principal may do in a specific context and against a specific resource/action, as decided by Core policy.
- **Entitlement:** the commercial/contractual scope enabled for an organization or workspace.

Verticals and System AI may propose domain capabilities. System Core governs the canonical catalog, naming, approval, lifecycle, and version. Consumer Registry associates approved capabilities with consumers/contracts. Neither a proposal nor a declaration grants user access. Core evaluates identity, workspace, membership, license, entitlement, consumer assignment, capability/action, and policy/evidence before returning `ALLOW` or `DENY`.

## 10. Context Flow

```text
System Core L1 produces authorized context
        |
        v
Universal Adapter validates and transports it
        |
        v
Registered consumer uses it within its domain
```

Only System Core L1 can resolve and produce trusted authorized context. Consumer Registry identifies the eligible consumer; Capability Governance supplies governed capability semantics; Context Governance limits the data/scope Core emits.

Consumers may create their own domain context for their internal workflows, but that context is not trusted System authorization context. A consumer cannot create or alter a trusted Core ContextEnvelope, infer permissions from an identifier, or broaden Core-issued scope. The Adapter cannot create, interpret as policy, or extend that context.

Context is minimized, purpose- and consumer-bound, workspace-scoped where applicable, time-bounded, and traceable. It does not contain passwords, private authentication tokens, full vertical data by default, internal Core policies, or direct database credentials/routes.

## 11. Security Governance

All integrations must preserve:

- **Least privilege:** disclose only the minimum context and capabilities required for the authorized operation.
- **Fail closed:** deny/stop on unavailable Core, missing evidence, unsupported contract, invalid binding, expiry, revocation, or ambiguity.
- **Traceability and audit:** correlate consumer, contract/version, capability/action, Core decision, context issuance/use, and outcome under approved policies.
- **Separation of responsibilities:** Core governs; Registry catalogs; Capability Governance governs capability semantics; Context Governance limits context; Adapter integrates; consumers operate their own domains; AI reasons within authorized bounds.
- **Contract versioning:** explicit owner/version, compatibility assessment, migration/deprecation, and rejection of unsupported versions.
- **No implicit trust:** registration, authentication, user-supplied references, local cache, adapter handshake, capability declaration, or model output is not authorization.
- **Isolation:** no cross-vertical, cross-organization, or cross-workspace access without a specific governed contract and Core authorization.
- **No direct storage access:** adapters and System AI do not receive credentials or routes for vertical databases.
- **No authority duplication:** consumers may further restrict domain operations but cannot weaken or replace Core global authorization.
- **Evidence integrity:** context and authorization evidence remain bound to the approved principal, consumer, purpose, scope, capability/action, and validity defined by Core contracts.

## 12. Adding a New Vertical

An additional vertical, such as **Punto Cero Education**, follows the same governed path:

1. Establish an independent product/domain and name its owner; keep its domain data and workflows within that boundary.
2. Submit the application/service for System Consumer Registry onboarding and approval.
3. Propose domain capabilities with purpose, consumer, data/context requirements, risk, and authorization needs.
4. Obtain System approval for the capability definitions and their association with the consumer.
5. Define and approve the integration contract, version, and consumer-owned vertical adapter boundary.
6. Define the minimum context Core may authorize for that consumer and its purposes.
7. Validate the integration with Core, including denial, isolation, expiry/revocation, and incompatible-version cases.
8. Operate only through approved System contracts and the Universal Adapter integration boundary.

The new vertical must not create a new global login, global user identity, or independent global permission system. Its domain-specific rules may add restrictions but cannot override Core's global decision.

## 13. Adding External Systems

An external application, service, or workload integrates as a governed consumer:

- register an owner, purpose, environment, application/workload identity, adapter, and support contact;
- obtain approval for contracts, versions, capabilities, data/context scope, and security requirements;
- authenticate the application/workload using an approved mechanism distinct from human authentication;
- receive only the minimum context Core authorizes for the consumer and purpose;
- use approved capabilities only after Core authorization for each protected operation;
- preserve audit/correlation, error semantics, version compatibility, and revocation behavior;
- do not connect directly to private System or vertical databases or call another consumer's private interfaces.

External status does not create an exemption from Core governance. The external system remains responsible for its own domain and must not become an alternate authority for System identity or permissions.

## 14. Ownership Matrix

| Component / party | Owns and governs | Does not own |
|---|---|---|
| **System Core L1** | Canonical identity, session authority, authorization, workspace, licenses, entitlements, global capabilities, policies, and production of authorized context. | Vertical domain data, vertical workflows, or consumer-specific business rules. |
| **Consumer Registry** | Governed consumer catalog, owners/status, approved adapter and contract references/versions, and approved capability declarations. | Human identity or user access decisions. |
| **Capability Governance** | Canonical capability catalog, semantics, ownership, review, approval, risk/lifecycle, and versioning. | User permissions or commercial entitlement decisions. |
| **Context Governance** | Context scope, minimization, purpose, consumer binding, lifecycle, and delivery limits under Core authority. | Authentication or policy authority independent of Core. |
| **Universal Adapter Layer** | Contract translation/validation, authorized context transport, integration compatibility, and traceability. | Identity, permissions, capability creation, vertical data, or business workflows. |
| **Verticals / consumers** | Their application, domain data, workflows, and additional domain restrictions; consumer-owned edge mapping where needed. | Global identity, global authorization, System capability catalog, or another consumer's private domain. |
| **System AI** | Reasoning/assistance using registered, scoped, authorized context and capabilities. | Core authority, global users/permissions, or direct vertical data access. |
| **Universal Access Layer** | Authentication-flow orchestration, identity/session access path, and requests to Core. | Consumer catalog, vertical adapter behavior, or capability governance. |

## 15. Pending Decisions

The following implementation/operating details remain subject to explicit approval and are not newly decided by this master contract:

- final schemas and wire formats for shared contracts;
- final transport/protocol between Core, Adapter, consumers, and external systems;
- context and authorization evidence signing, key management, and anti-replay details;
- contract, adapter, capability, and context version policies where not already specified by a specific approved contract;
- deployment topology, environments, operations, availability, and rollout strategy;
- System approval roles, review criteria, and governance workflow for consumers/adapters/capabilities;
- advanced observability, audit retention, and privacy controls;
- context expiration, renewal, revocation propagation, and invalidation objectives;
- per-consumer capability assignment and approval granularity;
- human confirmation and retention requirements for particular System AI use cases.

No implementation should assume these details as an approved authority until their owning contracts and governance decisions are recorded.

## Related Contracts and Governance

- [Universal Access Layer and Universal Adapter Layer](./UNIVERSAL-ACCESS-AND-ADAPTER-LAYERS.md)
- [Universal Adapter Contract v1.0](./UNIVERSAL-ADAPTER-CONTRACT-v1.0.md)
- [System Consumer Registry Contract v1.0](./SYSTEM-CONSUMER-REGISTRY-CONTRACT-v1.0.md)
- [System Capability Governance Contract v1.0](./SYSTEM-CAPABILITY-GOVERNANCE-CONTRACT-v1.0.md)
- [System Context Governance Contract v1.0](./SYSTEM-CONTEXT-GOVERNANCE-CONTRACT-v1.0.md)
- [Vertical Integration Rules](./VERTICAL-INTEGRATION-RULES.md)
- [System Constitution](../governance/SYSTEM-CONSTITUTION.md)
- [System Core Foundation Architecture Decision](../governance/SYSTEM-CORE-FOUNDATION-ARCHITECTURE-DECISION.md)
