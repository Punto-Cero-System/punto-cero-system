# SYSTEM-CORE-IDENTITY-ARCHITECTURE-DESIGN.md

## 1. Purpose
Design the identity architecture for the System Core, defining the identity model, authentication boundary, and responsibilities without implementing actual authentication infrastructure.

## 2. Identity Model

### 2.1 Identity Representation within Core

The System Core represents identity through the following conceptual elements:

- **identityId**: Unique identifier for the identity within the System Core scope
- **identityReference**: Reference to the identity used across the System Core ecosystem
- **global identity**: The identity's role as a global identifier independent of any specific workspace or organization
- **ownership**: Ownership tracking through `owner_reference` field associated with organizations
- **organization relationship**: How the identity relates to organizations via `OrganizationReference`
- **workspace relationship**: How the identity relates to workspaces via `WorkspaceReference`

### 2.2 Identity Core Concepts

| Concept | Description |
|---------|-------------|
| **Identity Universal** | Universal identity model with identityId, identityType, status, source, createdAt, updatedAt |
| **Identity Reference** | `identity_reference: string` - opaque identifier used in execution contexts |
| **Identity Status** | 'active' \| 'inactive' \| 'suspended' \| 'revoked' - tracked but not managed by Core auth |
| **Identity Source** | External source identifier indicating where the identity originated |

### 2.3 What Core Identity NOT Represents

- **Passwords**: Never stored or managed by System Core
- **Credentials**: Never managed by System Core
- **Login**: Outside Core scope - handled by external identity providers
- **MFA**: Outside Core scope
- **Sessions**: Outside Core scope - managed by external systems
- **External tokens**: Outside Core scope - handled by external authentication systems

## 3. Authentication Boundary Design

### 3.1 Authentication Flow Architecture

```
External Identity Provider
    ↓
Authentication Adapter
    ↓
System Identity Context
    ↓
IdentityProvider (Core)
```

### 3.2 Responsibilities

#### External Identity Provider
- Authenticates user via external mechanisms (passwords, OAuth, MFA, etc.)
- Produces identity tokens/claims
- Manages user sessions
- Handles password policies, lockout policies, etc.

#### Authentication Adapter
- Validates external identity format
- Transforms external identity format to Core identity format
- Provides identityReference for Core usage
- Validates that identity meets Core requirements

#### System Identity Context
- Holds the authenticated identityReference
- Provides identityReference to Core components via Dependency Injection
- Maintains identity context for the current request

#### IdentityProvider (Core)
- Receives already-authenticated identityReference
- Provides identity resolution via Repository pattern
- Does NOT perform authentication
- Provides identityReference for use in AuthorizationEngine decisions

### 3.3 Core Identity Boundary

The System Core **NEVER**:
- Performs authentication
- Handles passwords or credentials
- Manages login sessions
- Processes MFA
- Validates external tokens

The System Core **RECEIVES** authenticated identityReference from external sources and uses it for authorization decisions only.

## 4. Responsibilities Summary

| Component | Responsibility | NOT Responsibility |
|-----------|---------------|-------------------|
| **IdentityProvider** | Provide identityReference, resolve identity records | Authenticate users, manage passwords, handle sessions |
| **Authentication Adapter** | Validate and transform external identity | Perform authentication, manage sessions |
| **External Identity Provider** | Authenticate users, manage credentials | Provide identityResolution to Core, manage Core identity state |

## 5. Future Integrations

- **External Identity Providers**: OAuth providers (Google, Azure AD, etc.)
- **Identity Federation**: Federation with external identity systems
- **Multi-factor Authentication**: Integration with MFA providers
- **Session Management**: External session management systems

---

*This document defines the identity architecture boundary. No actual authentication infrastructure is implemented within the System Core.*