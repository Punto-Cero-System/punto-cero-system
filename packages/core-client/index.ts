# Core Client - Official Communication with Core L1

**Purpose**: Provide the official client for communication with System Core L1. This client consumes only contracts and does not contain business logic or vertical knowledge.

**Owner**: System Core L1

**Version**: 1.0

## 1. Scope and Boundaries

### 1.1 What This Client Consumes

- All shared contracts defined in `packages/contracts/`
- Identity, session, authorization, context, capability, license, entitlement, workspace, organization contracts
- Execution grant verification and validation

### 1.2 What This Client Does NOT Know

- Vertical domains (Legal, Medical, Business)
- Vertical business rules or workflows
- Specific transport protocols (HTTP, gRPC, etc. - transport is contract-agnostic)
- Vertical database structures or data models

### 1.3 Core Responsibilities of This Client

- Contract consumption and validation
- Execution grant verification
- Context envelope validation
- Capability authorization checking
- License and entitlement reference resolution

## 2. Client Interface (Conceptual)

```typescript
// Core client conceptual API (contract consumption only)

// Identity consumption
export interface ConsumeIdentity {
  resolvePrincipal(principal: string): Promise<IdentityResolutionResult>;
  verifyCanonicalIdentity(canonicalId: string): Promise<boolean>;
}

// Session consumption
export interface ConsumeSession {
  validateSession(sessionId: string): Promise<SessionValidationResult>;
  refreshSession(sessionId: string): Promise<SessionRefreshResult>;
}

// Authorization consumption
export interface ConsumeAuthorization {
  authorize(principal: string, capability: string, context: ContextEnvelope): Promise<AuthorizationDecision>;
  verifyExecutionGrant(grant: ExecutionGrant): Promise<boolean>;
}

// Context consumption
export interface ConsumeContext {
  validateContext(contextEnvelope: ContextEnvelope): Promise<ContextValidationResult>;
  checkContextScope(contextEnvelope: ContextEnvelope, requiredScope: string): Promise<boolean>;
}

// Capability consumption
export interface ConsumeCapability {
  checkCapabilityApproval(capabilityId: string, consumerId: string): Promise<CapabilityCheckResult>;
  verifyCapabilityInContext(capabilityId: string, context: ContextEnvelope): Promise<boolean>;
}

// License and entitlement consumption
export interface ConsumeLicense {
  verifyLicense(licenseReference: string): Promise<LicenseVerificationResult>;
  verifyEntitlement(entitlementReference: string): Promise<EntitlementVerificationResult>;
  checkWorkspaceAccess(workspaceReference: string, consumerId: string): Promise<boolean>;
}
```

## 3. Key Principles (from Architecture Reference Model)

- This client consumes ONLY contracts - no business logic, no vertical knowledge
- All authority flows from Core L1; this client is a passive consumer of Core decisions
- No component may bypass Core authorization through this client
- The client does not create, expand, or modify any authorized scope
- All decisions returned by this client are read-only reflections of Core L1 authority
- The client must fail closed when Core is unavailable or evidence is invalid

## 4. Dependency Relationships

- Depends on `packages/contracts/` for all contract definitions
- Depends on Core L1 authority for all decisions
- Provides contract consumption services to `packages/universal-adapter/`, `apps/gateway/`, and `apps/portal/`
- Does NOT depend on any vertical implementations (Legal, Medical, Business)
- Does NOT depend on System AI specific implementations