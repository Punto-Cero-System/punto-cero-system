# Gateway - Gateway Oficial de Punto Cero System

**Purpose**: Represent the single entry point toward Core L1. Must utilize exclusively Core Client, Contracts, Context Engine, Consumer Registry, and Universal Adapter. No business rules.

**Owner**: System Core L1

**Version**: 1.0

## 1. Purpose

The Gateway represents the unique entry point toward Core L1 for the Punto Cero System ecosystem. It provides a unified access point without implementing business rules or vertical-specific logic.

## 2. Gateway Restrictions (Mandatory)

The Gateway MUST ONLY utilize:

- **Core Client**: Official communication with Core L1 (packages/core-client/)
- **Contracts**: All shared contracts from packages/contracts/
- **Context Engine**: Official context management (packages/context-engine/)
- **Consumer Registry**: Official consumer registry (packages/consumer-registry/)
- **Universal Adapter**: Official integration surface (packages/universal-adapter/)

The Gateway MUST NOT:

- Contain business logic of any kind
- Implement vertical-specific rules (Legal, Medical, Business, One)
- Create alternative authorization pathways
- Duplicate identity resolution from Core L1
- Provide alternative authentication mechanisms
- Implement its own capability evaluation

## 3. Gateway Entry Flow

All requests follow this path:

1. Entry point receives request
2. Core Client communicates with Core L1 (identity, session, authorization)
3. Context Engine provides authorized context
4. Consumer Registry validates the requesting consumer
5. Universal Adapter mediates the integration
6. Result returned through approved boundary

No step may be skipped or rearranged. The order is mandatory.

## 3. Gateway Operations (Conceptual)

- `authenticateAndAuthorize(principal, requestedCapability, requestedContext)`: Full flow through Core L1
- `validateConsumerIntegration(consumerId)`: Validates consumer via Consumer Registry
- `getAuthorizedContext(consumerId, capability)`: Gets authorized context via Context Engine
- `mediateIntegration(consumerId, request)`: Mediates via Universal Adapter

## 4. Dependency Relationships

- Depends on `packages/core-client/` for Core L1 communication
- Depends on `packages/contracts/` for all contract definitions
- Depends on `packages/context-engine/` for context management
- Depends on `packages/consumer-registry/` for consumer validation
- Depends on `packages/universal-adapter/` for integration mediation
- Provides unified entry point to `apps/portal/`, `packages/universal-adapter/`, and external systems
- Does NOT depend on Legal, Medical, Business, or One business implementations
- Does NOT contain business rules or vertical logic

## 5. Key Principles (from Architecture Reference Model)

- Single entry point toward Core L1 (www.puntocerosystem.com is the System/One commercial entry)
- Gateway does not acquire identity or authorization authority by transporting requests
- All authority flows from Core L1; gateway is a passive entry point
- Gateway must fail closed when any upstream component denies or is unavailable
- No gateway by consumer or vertical (each consumer uses the same System gateway)
- Gateway configuration must follow approved contracts and governance decisions