# SYSTEM CORE L1 CONTRACT v1.0

**Status:** Official conceptual contract for System Core L1 as the single authority of the Punto Cero ecosystem. This document defines responsibilities, boundaries, and conceptual contracts only. It does not define implemented APIs, wire protocols, data models, or production behavior.

**Owner:** System / System Core L1

**Version:** 1.0

**Scope:** Punto Cero System, Universal Access Layer, Universal Adapter Layer, registered consumers, verticals, and System AI.

## 1. Purpose

This document establishes the official conceptual contract for System Core L1. Its purpose is to define Core L1 as the unique architectural authority for identity, sessions, authorization, context, capability governance, consumer governance, and workspace/organization resolution across the Punto Cero ecosystem.

Core L1 exists so that no consumer, adapter, vertical, or AI system can independently decide global identity, membership, workspace, authorization, capability, or context authority.

## 3. Architectural Position

System Core L1 sits at the center of the Punto Cero architecture. It does not replace the Universal Access Layer, the Universal Adapter Layer, Consumer Registry, Capability Governance, Context Governance, verticals, or System AI. Instead, it is the authority that those components consult, validate against, and produce under.

```text
User / Principal
   |
   v
Universal Access Layer
   |  authentication, session, canonical identity resolution
   v
System Core L1
   |  identity, sessions, authorization, context, capabilities,
   |  consumer eligibility, workspace, organization, license,
   |  entitlement, permissions
   v
Universal Adapter Layer
   |  contract translation, authorized-context delivery
   v
Registered Consumer / Vertical Adapter / System AI
```

### 4.1 Identity

Core L1 is the unique authority for canonical identity resolution.

- Resolve an authenticated principal to a stable, canonical identity reference.
- Maintain the identity lifecycle: creation, mapping, assurance, updates, deactivation, and revocation.
- Prevent parallel global identity authorities.
- Ensure consumers and adapters reference Core-owned identity, not local or inferred identity.
- Do not expose full identity attributes unless authorized by a Core-approved context/grant contract.

### 4.2 Authorization

Core L1 is the final authority for whether a principal may perform an action in a given context.

- Evaluate identity, organization, workspace, membership, license, entitlement, capability, action, scope, purpose, and applicable policy.
- Decide ALLOW or DENY for every operation where Core authority is required.
- Never grant access implicitly.
- Fail closed when evidence is missing, expired, incompatible, or Core is unavailable.
- Produce authorization results and, when the approved execution contract requires it, a Core-issued execution grant.
- Keep user-facing permissions separate from capability declarations and system capabilities.

### 4.3 Context

Core L1 is the sole authority for resolving and producing authorized context.

- Resolve organization, workspace, and other bounded context references.
- Produce context scoped to a principal, consumer, purpose, capability, action, workspace, and validity period.
- Ensure context is minimized and only what Core authorizes is released.
- Bind context to consumer, purpose, scope, and validity.
- Prevent context leakage across organizations, workspaces, vertical domains, or consumers without an explicit Core-approved contract.
- Provide revocation and invalidation semantics as required by the approved context contract.

### 4.4 Capability Governance

Core L1 governs the capability catalog that consumers may request.

- Maintain the canonical capability catalog with owner, semantics, risk classification, lifecycle, versioning, and approval.
- Accept capability proposals while reserving catalog approval and activation for Core governance.
- Ensure capabilities describe possible operations, not permissions.
- Link capabilities to approved consumers, adapters, and contracts where required.
- Keep capability governance separate from user permission decisions and commercial entitlements.

### 4.5 Consumer Governance

Core L1 governs which consumers are eligible to integrate.

- Maintain the consumer registry of registered applications, services, and systems.
- Validate consumer identity, owner, lifecycle status, approved adapter, contract version, and declared capabilities.
- Ensure registration is not confused with human authorization.
- Prevent a consumer from creating its own global identity, permission, capability, or license authority.
- Control consumer activation, suspension, deprecation, and retirement.

### 4.6 Session Governance

Core L1 governs the universal session lifecycle.

- Create, validate, expire, and revoke universal sessions when the approved access contract requires it.
- Bind the session to the authenticated principal, organization/workspace context, consumer/action, and Core decision.
- Ensure the session cannot be used as a substitute for authorization.
- Fail closed if session evidence is invalid, expired, or Core cannot validate it.

### 4.7 Workspace Resolution

Core L1 resolves the workspace that a principal and consumer operate within.

- Resolve the workspace according to Core-approved deterministic rules and stored preferences.
- Never select an arbitrary workspace.
- Return only the workspace reference authorized for the operation, not proof of permission.
- Support multiple authorized workspaces through explicit Core rules and preference handling.

### 4.8 Organization Resolution

Core L1 resolves the organization that owns the license, entitlement, membership, and tenancy context.

- Resolve the organization associated with the principal and the consumer/action being requested.
- Use the organization as the logical boundary for tenancy, isolation, license, entitlement, and policy.
- Keep organization references scoped and non-authoritative by themselves.

## 5. Services Exposed Conceptually

System Core L1 exposes conceptual services. These are not implemented APIs, endpoints, wire schemas, DTOs, or transport definitions. They describe the operations Core is responsible for owning.

### Resolve Identity

- Resolve the canonical identity for an authenticated principal.
- Return only the identity reference and Core-authorized assurance/status required by the contract.

### Create Session

- Create a universal session for an authorized principal where the approved access contract requires it.
- Bind the session to identity, context, consumer, capability, action, scope, and validity.
- Return session reference and correlation/audit context.

## 8. Relationship with Universal Access Layer

The Universal Access Layer is the entry boundary for users and approved workloads. It:

- starts authentication;
- resolves external subjects to canonical Core identities;
- creates and manages universal sessions;
- requests identity/session and authorization decisions from Core;
- completes registered product callbacks only after Core has approved required decisions;
- fails closed when identity, session, or authorization cannot be established.

The Universal Access Layer is not an identity provider, login system, or replacement for Core. It does not grant legal authority. It consumes Core-approved identity, session, and authorization controls.

## 9. Relationship with Universal Adapter Layer

The Universal Adapter Layer is the integration boundary between Core and registered consumers.

- It validates consumer registration, contract version, scope, audit correlation, and consumer compatibility.
- It transports only Core-authorized context and evidence.
- It translates contracts without widening scope or manufacturing authority.
- It enforces least privilege and consumer isolation.
- It does not authenticate users, issue global tokens, own sessions, or replace Core authorization.

Core is the source of authority; the Universal Adapter Layer is the messenger.

## 10. Relationship with Consumer Registry

The Consumer Registry is owned by System Core L1 and describes eligible integrations. It:

- records registered consumers, their owners, lifecycle status, approved adapters, contract versions, and declared capabilities;
- provides evidence for integration compatibility;
- does not authorize users;
- does not grant permission for a request;
- does not replace Core identity or authorization decisions.

The registry answers: "which integration is eligible?" Core authorization answers: "may this principal perform this action?"

### Resolve Workspace

- Resolve the specific workspace for the request based on Core-approved rules and stored preference.
- Return the workspace reference scoped to the authorized operation.

### Resolve Organization

- Resolve the organization for the principal and requested consumer/action.
- Return the organization reference as an authorized context element.

### Resolve Consumer

- Validate the consumer against the governed registry.
- Return the consumer metadata used for compatibility and integration checks only.

### Evaluate Authorization

- Evaluate whether the principal, in the given organization, workspace, consumer, capability, action, purpose, and scope, may execute the operation.
- Return an explicit ALLOW or DENY decision and the evidence needed to justify it.

### Resolve Context

- Resolve the authorized context for the operation.
- Return scoped, bounded, Core-authorized context and references.

## 8. Relationship with Universal Access Layer

The Universal Access Layer is the entry boundary for users and approved workloads. It:

- starts authentication;
- resolves external subjects to canonical Core identities;
- creates and manages universal sessions;
- requests identity/session and authorization decisions from Core;
- completes registered product callbacks only after Core has approved required decisions;
- fails closed when identity, session, or authorization cannot be established.

The Universal Access Layer is not an identity provider, login system, or replacement for Core. It does not grant legal authority. It consumes Core-approved identity, session, and authorization controls.

## 9. Relationship with Universal Adapter Layer

The Universal Adapter Layer is the integration boundary between Core and registered consumers.

- It validates consumer registration, contract version, scope, audit correlation, and consumer compatibility.
- It transports only Core-authorized context and evidence.
- It translates contracts without widening scope or manufacturing authority.
- It enforces least privilege and consumer isolation.
- It does not authenticate users, issue global tokens, own sessions, or replace Core authorization.

Core is the source of authority; the Universal Adapter Layer is the messenger.

## 10. Relationship with Consumer Registry

The Consumer Registry is owned by System Core L1 and describes eligible integrations. It:

- records registered consumers, their owners, lifecycle status, approved adapters, contract versions, and declared capabilities;
- provides evidence for integration compatibility;
- does not authorize users;
- does not grant permission for a request;
- does not replace Core identity or authorization decisions.

The registry answers: "which integration is eligible?" Core authorization answers: "may this principal perform this action?"

## 11. Relationship with Capability Governance

Capability Governance is a responsibility owned by Core L1 and provides the capability catalog. It:

- maintains capability semantics, owners, risk, lifecycle, versioning, and approval;
- keeps capability declarations distinct from permissions, entitlements, and authorization decisions;
- enables the Core authorization evaluation to reason over the approved capability set.

Capability Governance describes what is declared; Core Authorization decides whether a principal may invoke an operation.

## 12. Relationship with Context Governance

Context Governance is a responsibility owned by Core L1 and controls what context may be produced and released.

- Core resolves organization, workspace, and bounded context references.
- Context Governance establishes scope, minimization, purpose, consumer binding, validity, and delivery limits.
- Core remains the authority that authorizes context; Context Governance cannot grant permission.

Core produces authorized context; Context Governance shapes how it may be shared and consumed.

## 13. Relationship with System AI

System AI is a registered, governed consumer. It:

- consumes only scoped, minimized, Core-authorized context and approved capabilities;
- operates through the Universal Adapter Layer or an explicitly approved contract boundary;
- is never allowed to read vertical databases directly;
- never infers permission from prompts, identity claims, or workspace references alone;
- never broadens Core-approved scope;
- is never allowed to retain context beyond its approved purpose;
- must pass every action through Core policy and audit controls.

System AI does not hold global permissions and is not a second Core authority.

## 14. Relationship with Future Verticals

Future verticals remain consumers of System-authorized controls. They must:

- implement their own adapters at their own boundaries;
- operate only on their own domain data within the authorized scope;
- keep their business rules and domain data private from other consumers;
- not depend directly on other verticals for their operations;
- request authorization from Core for the actions they need;
- integrate through the Universal Adapter Layer for System-governed contract exchange.

Verticals do not own identity, workspace, capability catalog, licenses, entitlements, or global authorization.

## 15. Core Design Principles

System Core L1 is designed around the following principles:

### Single Source of Truth

Canonical identity, session, authorization, workspace, organization, capability, and context authority live in a single System Core L1 location. Consumers and adapters must not maintain parallel authorities.

### Fail Closed

Any missing, expired, incompatible, or invalid evidence causes denial. Core unavailability results in denial by default. Success-shaped fallbacks are prohibited.

### Contract First

All shared exchanges are defined by approved contracts before implementation. Contracts define owners, versions, semantics, error behavior, audit/correlation, and compatibility policy.

### Zero Trust

No caller is trusted by default. Every operation is verified against Core identity, context, capability, license, entitlement, membership, and policy evidence.

### Explicit Authorization

Authorization is granted explicitly by Core for a specific principal, consumer, workspace, capability, action, purpose, and scope. Implicit access is not allowed.

### Context Isolation

Context is scoped, minimized, and bound to consumer, purpose, scope, and validity. Cross-domain or cross-workspace context requires an explicit Core-approved contract.

### Domain Isolation

Verticals and consumers own their data and rules. They never gain direct access to another consumer's private store, API, code, or data through Core.

### Versioned Contracts

All contracts, capabilities, adapters, and context deliveries carry explicit versions and compatibility rules. Changing or removing a mandatory field is breaking and requires a new contract version and migration plan.

## 16. Ownership Matrix

| Component / party | Owns and governs | Does not own |
|---|---|---|
| **System Core L1** | Canonical identity, sessions, authorization, workspace, organization, capability catalog, license, entitlement, authorized context, and production of Core-authorized evidence/grant. | Vertical domain data, vertical workflows, consumer business rules, System AI reasoning, or another consumer's private domain. |
| **Universal Access Layer** | Authentication flow orchestration, session entry, canonical identity resolution path, and Core authorization request path. | Identity authority, permission, vertical data, or capability catalog. |
| **Universal Adapter Layer** | Contract translation, version compatibility, authorized-context delivery, integration traceability. | Identity, authorization, capability creation, vertical data, business workflows. |
| **Consumer Registry** | Governed consumer catalog and integration eligibility evidence. | Human identity or user access decisions. |
| **Capability Governance** | Canonical capability catalog and lifecycle semantics. | User permissions or commercial entitlement decisions. |
| **Context Governance** | Context scope, minimization, purpose, consumer binding, and release limits. | Independent policy or authorization authority. |
| **Verticals** | Their data, workflows, and domain-specific restrictions. | Global identity, global authorization, System capability catalog, or another vertical's data. |
| **System AI** | Reasoning and assistance using approved, scoped context and capabilities. | Core authority, global users/permissions, or direct vertical data access. |
| **Wider Legal, Medical, Business domains** | Their specialized models, rules, data, and workflows. | System-wide identity, authorization, or integration governance. |

## 17. Future Evolution

The following areas are intentionally left as pending decisions. They must be resolved by separately approved contracts and governance decisions. This document does not define transport, APIs, events, replication, observability, scalability, deployment, or resilience.

Pending decisions include, but are not limited to:

- final schemas and field semantics of Core-owned contracts;
- concrete API routes, request/response envelopes, and error codes;
- cryptographic signing, verification, anti-replay, and evidence binding;
- context expiration, renewal, revocation propagation, and invalidation latency;
- event schema, delivery, and retention;
- replication topology, consistency, and failover;
- observability, audit retention, privacy controls, and telemetry;
- scaling strategy, capacity targets, and deployment topology;
- security, availability, and release strategy.

Until those areas are governed by approved contracts, no implementation should be considered part of System Core L1 authority or production readiness.

---
**Independence note:** This contract consolidates and formalizes the authority boundaries already established in the reviewed foundation documents. It does not change those decisions. It also does not create new services, endpoints, or TypeScript interfaces. All changes to the working copy in this command are limited to adding this conceptual document.

System Core L1 owns and governs information used for cross-cutting system authority. It does not own vertical business information.

Core L1 owns:

- canonical identities;
- organization records and references;
- workspace definitions and references;
- consumer registry and approved integration metadata;
- capability catalog and lifecycle metadata;
- permissions and policy evidence used for authorization;
- entitlements used by Core authorization;
- licenses used to enable scope;
- session lifecycle and state;
- authorized context and execution evidence produced by Core.

Core does not own vertical business data. It may reference vertical data only as authorized by approved contracts.

## 7. Information NOT Owned

System Core L1 does not own, and must not be treated as the authority for, the following domains. Each owner retains control of its data, rules, workflows, and models.

### Legal

Legal owns its domain models, evidence, flows, rulings, client relationships, and operating rules. Core provides identity/session/authorization/context only where the approved system contract allows.

### Medical

Medical owns its specialized patient data, clinical workflows, privacy requirements, and local policies. Core cannot treat medical domain data as general system data and cannot infer permission from prompt, identity, or workspace alone.

### Business

Business owns its commercial notebooks, operations, entities, rules, and workflows. Core governs access and integration; it does not substitute for Business domain decisions.

### System AI

System AI owns its reasoning interfaces and governed consumption patterns. It does not own identity, authorization, capability catalog, or vertical data. It must consume authorized context and approved capabilities through governed boundaries.

### Empty / Non-owned by System

Empty is neither a vertical owned by Punto Cero System nor a reason to create a parallel global authority. If an Empty experience exists, it must integrate through the approved Universal Access Layer and System Core L1 controls, not acquire independent identity or authorization authority.
