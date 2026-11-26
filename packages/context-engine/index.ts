# Context Engine - Context Management Motor

**Purpose**: Implement the engine responsible for context construction, validation, composition, propagation, expiration, and isolation. Always under authority of Core L1.

**Owner**: System Core L1

**Version**: 1.0

## 1. Purpose

The Context Engine is the official system component responsible for the complete lifecycle of authorized context envelopes. All operations are performed under the explicit authority of Core L1, and the engine never independently decides what context to produce or release.

## 2. Core Functions

### 2.1 Context Construction

- Build authorized ContextEnvelopes per the Context Contract
- Scope context to principal, consumer, purpose, organization/workspace, capability/action, and validity
- Ensure minimal context disclosure - only what Core authorizes is included
- Bind context to consumer, purpose, scope, and validity as established by Core

### 2.2 Context Validation

- Validate ContextEnvelope against Core-authorized contract
- Verify context scoping and binding rules
- Check minimization compliance (only minimum required context)
- Validate integrity signatures and anti-replay mechanisms (per approved contract)
- Verify context has not expired or been revoked

### 2.3 Context Composition

- Compose context from multiple authorized sources when explicitly permitted by Core
- Merge context while respecting minimization principles
- Resolve conflicts according to Core policy (last-authorized-wins or explicit priority)
- Ensure composed context does not exceed authorized scope

### 2.4 Context Propagation

- Propagate authorized context through the Universal Adapter Layer
- Ensure context remains bounded and minimized during transmission
- Maintain correlation IDs for traceability under approved audit policy
- Do not expand context scope during propagation

### 2.5 Context Expiration

- Enforce context validity periods as established by Core
- Handle renewal and revalidation per Core policy
- Propagate revocation notices when context is invalidated
- Ensure expired context is not used for new operations

### 2.6 Context Isolation

- Enforce domain isolation: context cannot cross organizations, workspaces, or verticals without explicit Core-approved contract
- Enforce consumer isolation: one consumer's context does not extend to another without explicit Core contract
- Prevent context leakage across bounded contexts
- Apply vertical domain restrictions as authorized by Core

## 3. Key Principles (from Architecture Reference Model)

- Core L1 is the unique authority to resolve and produce authorized context
- Only the minimum context required for a specific operation is produced and released
- Context is always scoped to principal, consumer, purpose, organization/workspace, capability/action, and validity
- Prohibit crossing between organizations, workspaces, and verticals unless specific contract and explicit Core authorization permit it
- Adapters and System AI do not receive credentials or vertical database paths
- All governance decisions flow from Core L1; the engine implements Core's governance
- Context integrity: any signature, anti-replay mechanism, or trusted transport must belong to the approved contract

## 4. Dependency Relationships

- Core authority: all decisions and authorization ultimately from Core L1
- Consumes contracts from `packages/contracts/` (context-contract.md)
- Provides context services to `packages/universal-adapter/`, `apps/gateway/`, and `apps/portal/`
- Consumes authorization decisions from Core L1 / `packages/authorization-contract.md`
- Does NOT independently decide what context to produce or release
- Does NOT expand context beyond what Core has authorized
- Does NOT provide access to vertical database paths or credentials

## 5. Operations (Conceptual, no business logic)

- buildContext(request): ContextEnvelope - constructs authorized context per Core rules
- validateContext(contextEnvelope): boolean - validates context per Core contract
- composeContext(contexts: ContextEnvelope[]): ContextEnvelope - composes multiple contexts per Core policy
- propagateContext(contextEnvelope: ContextEnvelope): boolean - propagates context through adapter layer
- checkExpiration(contextEnvelope): boolean - verifies context validity per Core policy
- isolateContext(contextEnvelope: ContextEnvelope): boolean - verifies context isolation per Core policy