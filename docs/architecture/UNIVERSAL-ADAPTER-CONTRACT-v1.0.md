# UNIVERSAL ADAPTER CONTRACT v1.0

**Status:** Conceptual architectural contract for review. This document does not define implemented APIs or certify production readiness.
**Scope:** System Core L1, Universal Adapter Layer, registered consumers, vertical adapters, and System AI.
**Version:** 1.0

## 1. Purpose

The Universal Adapter Layer is the official integration boundary between System Core L1 and registered consumers. It translates and mediates approved contracts, authorized context, and capability requests so consumers can integrate consistently without depending directly on Core internals or on one another.

The layer supports current and future verticals and provides System AI a governed path to consume authorized context and capabilities. It does not own identity or authorization decisions, and it does not absorb consumer-domain behavior.

This is a conceptual contract. Names and objects below describe architectural concepts, not TypeScript interfaces, API endpoints, wire schemas, or implementation guarantees.

## 2. Position within Punto Cero System

```text
                         System Core L1
                               |
                               v
                   Universal Adapter Layer
                               |
              +----------------+----------------+
              |                |                |
              v                v                v
            Legal           Medical          Business
              |
              v
          System AI
```

The diagram shows the governed integration boundary, not a requirement that System AI be downstream of Legal. System AI is a separate registered consumer and receives only Core-authorized context/capabilities through the Universal Adapter Layer or another explicitly approved contract boundary. It must not access vertical data stores directly.

`www.puntocerosystem.com` remains the global System entry and One commercial experience. One has no separate identity authority or independent domain. Legal, Medical, and Business may retain their product domains, but use the same Universal Access Layer for user access.

## 3. Access Layer vs Adapter Layer

| Layer | Responsibility | It does not |
|---|---|---|
| **Universal Access Layer** | Identity resolution, authentication flow, universal session, and requesting authorization from System Core L1. | Translate vertical data, execute vertical workflows, or expose vertical capabilities to AI. |
| **Universal Adapter Layer** | Consumer integration, authorized context delivery, controlled capability mediation, contract translation, and version compatibility. | Authenticate users, create global identity, manage the universal session, or decide permissions. |

```text
Access Layer:  User -> Identity -> Session -> Authorization -> System Core L1
Adapter Layer: System Core L1 -> Authorized context/capability -> Consumer / System AI
```

A successful login is not an authorization decision. An adapter registration, handshake, or valid contract does not grant access by itself.

## 4. Universal Adapter Responsibilities

### Context delivery

Deliver only the context that Core has authorized for the specific consumer, workspace, capability, action, and purpose. Context must be scoped, minimized, versioned, and bounded by its validity. A consumer must not infer that omitted context is implicitly allowed.

### Capability exposure

Expose or mediate only capabilities declared by a registered consumer and enabled by Core policy, license, entitlement, workspace assignment, and authorization. A capability declaration is a statement of what a consumer can support, not a permission grant.

### Consumer isolation

Keep consumer contracts and data boundaries separate. A consumer must not gain access to another consumer's private data, APIs, code, or storage through the Universal Adapter. Cross-consumer interactions require an explicit System-governed contract, allowed data scope, owner, and authorization.

### Contract translation

Translate between approved System-facing contracts and consumer-facing adapter contracts. Translation must preserve identity/context references, authorization evidence, correlation, error meaning, and the security scope of the request. It must not widen scope, manufacture authority, or silently discard required evidence.

### Version management

Identify the contract version used by each integration and apply the compatibility policy in Section 10. Unsupported or incompatible versions fail explicitly; they must not be interpreted as a compatible request by default.

### Integration governance

Require consumer registration, declared capabilities, contract ownership, version, authorization requirements, error semantics, audit/correlation behavior, and lifecycle status. Registration and certification establish integration eligibility only; Core remains the authority for each access decision.

## 5. What the Universal Adapter Does Not Do

The Universal Adapter Layer does **not**:

- provide login or act as an identity provider;
- issue or manage a global JWT as an authority independent of Core;
- create or own global users or canonical identities;
- create, validate, or revoke the universal user session;
- decide permissions or replace System Core L1 authorization;
- own or issue global licenses or entitlements;
- replace System Core, its policy authority, or its execution-grant authority;
- connect directly to Legal, Medical, or Business databases;
- let System AI query vertical stores or discover private data directly;
- contain vertical workflows, business rules, or specialized domain models;
- make one vertical depend directly on another.

## 6. Relationship with System Core L1

**Core decides; Adapter communicates.**

System Core L1 is the authority for canonical identity, organization, membership, workspace, authorization, capabilities, licenses, and entitlements. Core determines whether a principal may perform a requested action and what context may be disclosed.

Conceptually, Core may provide an authorized integration envelope containing:

- canonical identity reference and relevant assurance/status;
- organization and workspace references;
- the consumer and capability/action being authorized;
- relevant membership, license, and entitlement evidence or references;
- authorization decision and, when the execution design requires it, a Core-issued grant;
- scope, purpose, validity, contract version, and correlation/audit references.

The exact wire contract and grant format are owned by the approved Core contract; this document does not define or imply an endpoint or token format.

The Adapter validates contract structure, version, scope bindings, expiry, consumer identity, and required evidence according to the contract. It may reject invalid or incompatible input, but it does not overturn a Core denial or derive an `ALLOW` from local state.

## 7. Relationship with Vertical Adapters

```text
System Core L1
      |
Universal Adapter Layer
      |
Vertical Adapter (consumer-owned boundary)
      |
Vertical product and domain
```

Example:

```text
Universal Adapter
      |
Legal Adapter
      |
Legal OS
```

The Universal Adapter Layer is the shared System integration boundary. A vertical adapter belongs to the consumer boundary and maps approved System contracts to that consumer's internal domain interface. It may implement domain-specific mapping and workflow invocation within the consumer's ownership.

For example, Legal retains cases, matters, clients, legal processes, and legal workflows. Medical and Business likewise retain their own domain models, records, policies, and workflows. A vertical adapter must not:

- implement a separate universal login or canonical identity authority;
- duplicate global System permissions, licenses, or entitlements;
- treat a user-provided workspace or capability reference as authorization;
- expose its private store or another vertical's store through the shared adapter.

## 8. Relationship with System AI

System AI is a registered consumer, not a Core authority. It consumes context and capabilities only after Core authorizes the specific principal, scope, purpose, workspace, and action.

```text
System Core L1
      |
Authorized context and capability
      |
Universal Adapter Layer
      |
System AI
```

System AI does not discover information by querying vertical systems directly. It does not connect to Legal, Medical, or Business databases, bypass consumer APIs, broaden Core-approved scopes, or infer permission from prompts or model output.

Any AI-initiated operation must be attributable to the applicable human, service, or agent principal and pass through Core authorization. Data minimization, retention, audit, and human-approval requirements remain explicit contract/product decisions.

## 9. Conceptual Contract Model

These are architectural objects and responsibilities, not source-code types or complete field schemas.

| Concept | Meaning |
|---|---|
| **Consumer** | A registered application or system, such as Legal, Medical, Business, One, or System AI, with an owner, lifecycle status, supported contracts, and declared capabilities. Registration is not authorization. |
| **Context** | The scoped, time-bounded set of identity, organization, workspace, and other permitted references that Core authorizes for a consumer and purpose. |
| **Capability** | A versioned declaration of an operation a consumer can provide or request. Core policy, assignments, license, entitlement, and authorization determine whether it may be invoked. |
| **Workspace** | A Core-governed operational scope associated with an organization. Its reference is context, not proof of permission. |
| **Authorization Evidence** | Core-owned decision or grant and its required bindings/evidence, such as principal, organization, workspace, consumer, capability/action, scope, validity, and policy reference. Consumers and adapters may validate it but may not fabricate or elevate it. |
| **Integration Contract** | The versioned agreement for request/response semantics, allowed data/context, ownership, authorization requirements, errors, audit/correlation, and compatibility between System and a consumer. |
| **Version** | The explicit version of the contract/schema/semantics used for a particular integration exchange. It is not inferred solely from package version or deployment date. |

Conceptual exchange:

```text
Core-authorized request
  = consumer + capability/action + scoped context
    + authorization evidence + contract version + correlation

Adapter result
  = translated consumer request/response
    + preserved scope and decision + normalized error/correlation
```

The actual serialization, transport, field names, cryptographic representation, and API routes require a separately approved technical contract.

## 10. Evolution Rules

### Backward compatibility

- Additive changes may be compatible only when existing consumers can safely ignore the new optional information and security semantics remain unchanged.
- Removing, renaming, or changing the meaning of a required field, authorization rule, scope, error, or behavior is potentially breaking.
- Unknown required semantics, invalid authorization evidence, or unsupported versions fail explicitly and closed.
- A compatibility declaration must not weaken Core authorization or expand data access.

### Versioning

- Every published integration contract has an owner and an explicit version.
- Compatible additions follow the approved minor-version policy; incompatible semantics require a new major contract version and a migration plan.
- Consumers identify the version they implement and the versions they accept.
- Version negotiation never downgrades security requirements or converts a denial to success.

### New consumers and verticals

- Each new consumer has a named owner, registration, declared capabilities, data/context scope, supported contract version, and lifecycle status.
- Onboarding verifies that the consumer uses the Universal Access Layer for user access and does not create global identity or authorization of its own.
- A new vertical implements its adapter at its own boundary and preserves its domain ownership.
- System AI and other non-human consumers use the same registration, authorization, scope, and audit requirements as applicable to their principal type.

### Change audit

- Contract changes record rationale, owner, affected consumers, compatibility decision, migration/deprecation dates, and approval evidence.
- Changes affecting shared semantics receive System review and review by affected consumer owners.
- Security-relevant changes additionally record authorization/scope impact and required validation evidence.
- Contract publication or consumer registration alone does not certify production readiness.

## 11. Conceptual Flow Example

An authenticated user requests access to Legal. The Access Layer has already established the identity/session and obtained the Core decision; this example starts at the integration boundary.

1. Core evaluates the principal's organization membership, workspace membership, license, entitlement, capability, and applicable policy.
2. Core authorizes the Legal workspace and the capability `legal.case.manage` for the requested action, and supplies only the context/evidence allowed by its contract.
3. Universal Adapter validates the consumer, contract version, authorization evidence, workspace binding, scope, and validity.
4. Universal Adapter translates the approved request into the Legal Adapter's consumer-facing contract without broadening the context or permission.
5. Legal Adapter maps the request to Legal OS. Legal applies its own case-domain rules and operates only on Legal-owned data within the authorized scope.
6. The result and correlation/error semantics return through the approved integration boundary. Core authorization remains authoritative; a Legal domain denial may further restrict the operation but cannot broaden global access.

If Core denies the request, evidence is absent/expired, or the contract is incompatible, the Adapter does not invoke Legal.

## 12. Security Boundaries

- **No shared databases:** System, consumers, and System AI do not gain direct database access to one another through this contract.
- **No duplicated global identity:** Core owns canonical identity. Consumers may maintain local profiles or domain principals only when explicitly mapped and never as a parallel global authority.
- **No Core bypass:** Consumer registration, routes, adapter handshakes, local caches, or AI output do not bypass Core authorization.
- **No local global permissions:** Consumers may enforce additional domain-specific restrictions, but they may not replace or weaken System's global authorization, licenses, or entitlements.
- **Least privilege:** Context is minimized and scoped to the consumer, workspace, capability/action, and purpose authorized by Core.
- **Integrity and expiry:** Authorization evidence and context are bound to the intended request/consumer/scope and validity window according to the Core contract. Expired, mismatched, replayed where prohibited, or unverifiable evidence is rejected.
- **Isolation:** Cross-organization, cross-workspace, or cross-consumer access requires explicit Core authorization and a contract permitting that exact flow.
- **AI boundary:** System AI receives only approved context/capabilities through a governed interface; it never queries vertical stores directly.
- **Auditability:** Integration exchanges retain request correlation and decision references under the approved audit policy without logging credentials or unnecessary sensitive payloads.
- **Failure closed:** Core or transport unavailability, missing evidence, unsupported contract versions, and validation failures do not produce success-shaped fallbacks.

## Related Architecture

- [Universal Access Layer and Universal Adapter Layer](./UNIVERSAL-ACCESS-AND-ADAPTER-LAYERS.md) — overall layer boundaries.
- [Vertical Integration Rules](./VERTICAL-INTEGRATION-RULES.md) — consumer integration rules.
- [System Constitution](../governance/SYSTEM-CONSTITUTION.md) — ownership and authority principles.
- [System Core Foundation Architecture Decision](../governance/SYSTEM-CORE-FOUNDATION-ARCHITECTURE-DECISION.md) — Core, authorization, runtime, consumer, and AI design decisions.
