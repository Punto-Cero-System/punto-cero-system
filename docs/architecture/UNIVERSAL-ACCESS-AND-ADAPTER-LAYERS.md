# Universal Access Layer and Universal Adapter Layer

**Status:** Architectural boundary and target responsibility model. This document does not certify that either layer is fully implemented or production-ready.
**Scope:** Punto Cero System, System Core L1, One, Legal, Medical, Business, and System AI.

## 1. Architectural Decision

Punto Cero System has two distinct cross-cutting layers:

1. **Universal Access Layer** establishes who the user or workload is, manages the universal session, and requests identity/context authorization from System Core L1.
2. **Universal Adapter Layer** is the shared integration boundary that translates approved contracts and authorized context between System Core/runtime and registered consumers, including Legal, Medical, Business, One, and System AI.

The Access Layer is not an adapter, and the Adapter Layer is not an identity provider, login system, or replacement for System Core L1. Neither layer can grant authority that Core has not approved.

```text
User
  |
  v
Public product entry
(www.puntocerosystem.com is the System/One commercial entry)
  |
  v
Universal Access Layer
  |  authentication, canonical identity, session
  v
System Core L1
  |  context, membership, license, entitlement, capability, authorization
  |  ALLOW + authorized context/grant
  v
Universal Adapter Layer
  |  contract translation and mediated consumer integration
  +-------------------+-------------------+-------------------+
  v                   v                   v                   v
Legal Adapter     Medical Adapter     Business Adapter    System AI Adapter
  |                   |                   |                   |
  v                   v                   v                   v
Legal product      Medical product     Business product    AI capabilities
```

One remains the commercial experience within the System entry. It does not have a separate identity authority or independent One domain. Legal, Medical, and Business may retain their public product domains, but those domains use the same Universal Access Layer.

## 2. Universal Access Layer

### Purpose

Provide a single, secure mechanism for people and approved workloads to enter Punto Cero products across domains.

### Responsibilities

- Start and complete authentication using the approved identity provider or federated protocol.
- Resolve the authenticated external subject to the canonical System identity through Core.
- Create, validate, expire, and revoke the universal session according to the Core-owned contract.
- Ask Core to resolve organizational and workspace context and evaluate membership, license, entitlement, capability, and authorization.
- Return the user to a registered product callback only after the required Core decision.
- Coordinate secure cross-domain handoff without relying on cookies shared across unrelated domains or placing long-lived credentials in browser URLs.

### Boundaries

- It may orchestrate authentication and session transport but is not the final authority for canonical identity or authorization.
- It must fail closed when Core is unavailable, the session is invalid, or authorization evidence is incomplete.
- It does not contain vertical business rules, vertical data access, or a parallel policy engine.
- It does not choose an arbitrary workspace. Workspace selection follows a Core-approved deterministic rule and stored preference where required.

## 3. Universal Adapter Layer

### Purpose

Provide the shared integration boundary between System-governed capabilities/runtime and registered consumers. It prevents direct, undocumented coupling between Core and vertical implementations.

### Responsibilities

- Translate and validate versioned contracts at the System-consumer boundary.
- Carry only the identity references, context, capability request, authorization evidence, and execution grant that Core has authorized for the operation.
- Mediate capability requests and responses through the approved System runtime/transport.
- Apply consumer registration and contract compatibility checks; registration alone does not grant authorization.
- Normalize consumer-facing errors and preserve correlation/audit references without disclosing unrelated context.
- Support consumer-specific adapters at the edge while keeping shared protocol and governance rules consistent.
- Provide System AI with only the context and capabilities authorized by Core, through the same governed integration boundary.

### Boundaries

- It does not authenticate users, create canonical identities, issue universal sessions, or perform login.
- It does not own or replace Core identity, context, authorization, capability, license, entitlement, or policy decisions.
- It does not turn a consumer registration, adapter handshake, route, or declared capability into an authorization grant.
- It does not access vertical databases directly on behalf of Core or System AI.
- It does not duplicate vertical business logic or make verticals depend directly on one another.

## 4. Access Layer vs Adapter Layer

| Concern | Universal Access Layer | Universal Adapter Layer |
|---|---|---|
| Primary flow | User/workload → authentication → canonical identity → session → Core authorization | Core-approved context/capability → contract translation → consumer or AI integration |
| Primary question | “Who is entering, what session is active, and may this principal enter the requested product?” | “How is an already authorized System request safely and consistently delivered to a consumer?” |
| Authority | Delegates identity and access decisions to System Core L1 | Enforces integration boundaries and carries Core-authorized evidence; does not decide access |
| Browser/domain role | Starts login and completes registered return flow | Not a browser login or cross-domain session mechanism |
| Failure behavior | Deny entry if identity/session/authorization cannot be established | Reject invalid or incompatible contract; never elevate an authorization decision |
| Explicit non-responsibility | No vertical integration translation or business execution | No login, identity provider, session ownership, or replacement Core |

In short:

```text
Access Layer:  User -> Identity -> Session -> Core authorization
Adapter Layer: Core -> Authorized context -> Capabilities -> Verticals / System AI
```

The Access Layer may cause Core to authorize an entry or capability. The Adapter Layer consumes the resulting authorized context/grant for integration or execution. A successful login is not itself an authorization decision, and an adapter handshake is not a login.

## 5. Relationship to System Core L1

System Core L1 governs canonical identity, organization, membership, workspace context, authorization, capabilities, licenses, and entitlements. It is the final authority for whether an operation is allowed.

The Access Layer calls Core-owned identity/session/authorization interfaces. The Adapter Layer and runtime consume Core-approved context and, where applicable, a signed execution grant. The Adapter Layer may validate contract structure, version, expiry, binding, and consumer registration; it must not replace the Core policy decision or silently re-authorize from local data.

This boundary is consistent with the Core design principle that the authorization authority decides, while runtime verifies an approved grant and executes. Transport components remain neutral and do not invent permissions.

## 6. Relationship to Vertical Adapters and Consumers

Legal, Medical, and Business remain independent consumers with ownership of their domain models, data, workflows, and business rules. Each consumer may implement a **vertical/consumer adapter** at its own boundary to map an approved System contract to its internal domain interface.

The Universal Adapter Layer provides the shared integration pattern and governance boundary; it does not absorb vertical adapters or vertical domain logic. A vertical adapter:

- accepts only registered, versioned System contracts;
- uses the authorized context/grant supplied for the operation;
- performs consumer-domain behavior within its own ownership;
- does not implement a separate universal login or global authorization authority;
- does not directly invoke another vertical or access another consumer's private store.

Vertical entry domains are product landing/entry points, not separate identity systems. They initiate the same Universal Access Layer flow and receive a secure return only for an authorized destination.

## 7. Relationship to System AI

System AI/Darwin is a consumer of System-governed capabilities, not a second Core or authorization authority. It may receive scoped, minimized context and invoke capabilities only through the Universal Adapter Layer (or another explicitly approved contract boundary) after Core authorization.

System AI must not:

- read Legal, Medical, or Business databases directly;
- infer permission from a prompt, identity claim, or workspace reference;
- broaden a Core-approved scope or retain context beyond its approved purpose;
- bypass the same identity, membership, capability, authorization, and audit controls applied to other consumers.

AI-generated actions must be attributed to the appropriate human, service, or agent principal and pass through Core policy. Whether a particular AI action is human-confirmed or may execute autonomously is a separate product/security decision.

## 8. Contract and Implementation Boundaries

- Public/shared DTOs and compatibility rules belong in approved contracts, such as `packages/contracts` or the appropriate runtime-contract package.
- Core Client is the System-side boundary for communication with Core L1; it must not report a real connection based only on local initialization.
- Context Engine and Consumer Registry may provide implementation components only when their authority, data ownership, and production wiring are explicit.
- `apps/portal` is a presentation entry, not an authentication authority.
- `apps/gateway` may host the System-side Access API/BFF if approved; an application gateway is not automatically the Universal Adapter Layer.
- `packages/universal-adapter` is the integration-layer implementation area, not the login system. Existing package names or placeholders do not prove complete production behavior.
- Contracts must specify owner, version, authentication/authorization requirements, allowed context, errors, audit/correlation, and compatibility policy.

## 9. Required Review Before Implementation

1. Confirm the Core L1 API/protocol and ownership of identity, sessions, authorization, and persistence.
2. Approve the Access Layer contract, identity-provider lifecycle, cross-domain return protocol, and revocation semantics.
3. Approve the Adapter Layer request/response, authorized-context/grant, consumer registration, and runtime transport contracts.
4. Define per-consumer callback registration, consumer identity, capability/action vocabulary, and contract versions.
5. Define workspace preference behavior when more than one workspace is authorized; never choose arbitrarily.
6. Confirm System AI's scopes, data minimization, audit, retention, and human-approval requirements.
7. Verify that implementations and historical documents follow these boundaries before declaring either layer operational.

