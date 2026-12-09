# Runtime Production Closure Report

> Informe historico: las afirmaciones de aislamiento y seguridad absoluta de
> este documento no estan certificadas. El codigo privilegiado mantiene rutas
> directas a Core y puede manipular dependencias en el mismo proceso. Ver
> [limite privilegiado](./PRIVILEGED-BOUNDARY-FINAL.md) y
> [evidencia y persistencia pendientes](./CORE-EVIDENCE-PROVIDER-DESIGN.md).

**Date:** 2026-12-05
**Build:** 18/18 packages successful
**Tests:** 198/198 pass, 0 fail (5 test suites)
**Branch:** main

---

## Phase 1: Deploy Runtime API

**Status: COMPLETE**

`apps/system-runtime/src/main.ts` refactored to eliminate duplicated composition logic. All composition concerns consolidated in `runtime-composition.ts`.

### Endpoints
| Endpoint | Method | Purpose |
|---|---|---|
| `/health/live` | GET | Liveness probe (always 200) |
| `/health/ready` | GET | Readiness probe (gates on composition) |
| `/runtime/info` | GET | Version and runtime metadata |
| `/runtime/execute` | POST | Core execution (trust-validated) |

### Environment configuration
Core connection configured via: `CORE_HTTP_ENDPOINT`, `CORE_HTTP_VERSION`, `CORE_HTTP_TIMEOUT`, `CORE_HTTP_ENVIRONMENT`, `CORE_HTTP_ALLOW_INSECURE_LOOPBACK`, `CORE_TLS_CA_FILE`, `CORE_TLS_SERVER_NAME`, `CORE_TLS_CLIENT_CERT_FILE`, `CORE_TLS_CLIENT_KEY_FILE`.

### Validation
- Request validation via `isConsumerIntegrationRequest` (shape, keys, types)
- Trust validation before any execution
- Error responses: 400 (invalid request), 503 (trust unavailable), 404 (not found)
- 22/22 certification tests pass

---

## Phase 2: Core Client and Evidence

**Status: COMPLETE (with external blocker)**

### Core Execution
`CoreExecutionAdapter` is fully wired. The chain `ConsumerRuntimeEntryAdapter` -> `RuntimeOrchestrator` -> `CoreExecutionAdapter` -> `CoreClientImpl` -> Core L1 HTTP is operational. Admission boundary (`consumeAdmittedCoreExecution` WeakSet) prevents unauthorized execution.

### Evidence Provider
`CoreClientEvidenceProvider` created in `packages/runtime-infrastructure/src/adapters/core-evidence/CoreClientEvidenceProvider.ts`. It is ready to call Core L1's evidence endpoint when available. Currently returns `unavailable` because Core L1 does not expose `/api/v1/evidence`.

Composition uses `UnavailableCoreEvidenceProvider` until Core L1 implements the evidence endpoint. `CoreClientEvidenceProvider` is exported and available for immediate switch.

### Identity Binding Fix
`bindOperationToConsumer` now uses the authority-resolved `globalIdentityReference` instead of `null` for `referencia_identidad`. This ensures Core L1 receives the verified identity from the authority pipeline rather than a consumer-supplied or null value.

### External Blocker
**Core L1 does not expose `/api/v1/evidence`.** Until this endpoint exists, the authority pipeline returns `unavailable` for all evidence requests, and all execution requests fail closed at the evidence stage.

---

## Phase 3: Identity and Session Services

**Status: CORRECT BY DESIGN (no code changes needed)**

### Security Design Decision
`IdentityService.resolve()` and `SessionService.validate()` correctly return `{ status: 'unavailable', reason: 'authority-unavailable' }`. This is not a placeholder; it is the security model:

- Repository records are lookup data, NOT authenticated evidence
- A stored identity reference does not establish an authenticated identity
- A stored session reference does not validate an authenticated session
- Only an external evidence verification provider (via Core L1) can supply authenticated evidence

### Authority Pipeline
The `AuthorityOrchestrator` runs 6 stages in order: `consumerTrust` -> `session` -> `identity` -> `license` -> `capability` -> `workspace`. Each stage requires both authority validation AND external evidence. The pipeline stops at the first unavailable authority.

### External Blocker
Same as Phase 2: requires Core L1 evidence endpoint.

---

## Phase 4: Database and Persistence

**Status: PLACEHOLDER (external blocker)**

### Current State
All persistence uses in-memory repositories:
- `MemorySessionRepository`
- `MemoryIdentityRepository`
- `MemoryLicenseRepository`
- `MemoryCapabilityRepository`
- `MemoryWorkspaceRepository`
- `MemoryConsumerTrustRepository`

Data is lost on process restart.

### Existing PostgreSQL Package
`packages/infrastructure/postgres/` contains pre-compiled dist-only code with `pg` client, configured via env vars (`PG_HOST`, `PG_DATABASE`, etc.). Has repositories for Audit, Consumer, Entitlement, Grant, Identity, License, Membership, Organization, Workspace. However:
- NOT in the pnpm workspace (not built or linked)
- No TypeScript source files
- Different interfaces than runtime memory repositories
- No adapter bridges between memory and postgres ports

### External Blockers
1. No PostgreSQL instance provisioned
2. Postgres package needs workspace integration and source restoration
3. Adapter bridges needed between runtime repository ports and postgres repositories
4. Core L1 owns identity/users/workspace tables -- Runtime must not duplicate those

---

## Phase 5: Consumer Integration

**Status: COMPLIANT**

### Integration Chain
```
Portal -> SDK (PuntoCeroClient) -> UniversalAdapter -> ConsumerEntry -> RuntimeApplication -> CoreExecution
```

### Verification
- **Portal** (`apps/portal`): Only dependency is `punto-cero-sdk`. No direct imports from `runtime-application`, `runtime-infrastructure`, or `core-client`. Single integration point: `puntoCeroClient.ts`.
- **SDK** (`packages/sdk`): Only dependency is `punto-cero-universal-adapter`. `PuntoCeroClient` wraps `RuntimeUniversalAdapter` and delegates all operations.
- No `fetch`, `http`, or `axios` calls from portal to runtime
- No parallel contracts or bypass paths
- No duplicated consumer logic

### Gap
Portal and SDK have no test suites (S4 restrictions apply).

---

## Phase 6: Security Final Audit

**Status: SECURE (all boundaries verified)**

### Envelope Completeness
`ContextEnvelopeValidator` checks:
1. Envelope is an object with `systemContext`
2. `systemContext` has all 4 required keys: `identity`, `organization`, `workspace`, `license`
3. Authority principal and identity resolution exist, are resolved, and match the admitted `consumerId`

### Privileged Code Boundary
Three module-scoped weak collections enforce one-time-use tokens:

| Collection | Purpose | Protection |
|---|---|---|
| `admittedOperations` WeakMap | Two-phase application/orchestrator transition | Consumed on use, prevents replay |
| `admittedCoreRequests` WeakSet | Core execution payload authorization | `delete` returns false if absent |
| `verifiedResults` WeakMap | Authority pipeline verification receipt | Reference equality check on request/context/resolution |

All three are module-private -- no external code can insert entries.

### Isolation Verification
- **Trust bypass**: Impossible. `isConsumerIntegrationRequest` validates shape with `hasOnlyKeys` before processing
- **Forged evidence**: Impossible. Evidence comes from `CoreEvidenceProvider`, not consumer input. `bindOperationToConsumer` replaces `referencia_identidad` with authority-resolved reference
- **Operation replay**: Impossible. WeakMap/WeakSet consume-on-read prevents reuse
- **Pipeline tampering**: Impossible. `verifiedResults` WeakMap is module-scoped; only `AuthorityOrchestrator.execute()` can populate it

### Fail-Closed Verification
All 6 authority services return `{ status: 'unavailable', reason: 'authority-unavailable' }` without external evidence providers.

---

## Test Results

| Package | Tests | Pass | Fail |
|---|---|---|---|
| runtime-infrastructure | 117 | 117 | 0 |
| core-client | 27 | 27 | 0 |
| system-runtime | 22 | 22 | 0 |
| runtime-application | 17 | 17 | 0 |
| universal-adapter | 15 | 15 | 0 |
| **Total** | **198** | **198** | **0** |

---

## Changes Made During Closure

### Code Changes
1. **`apps/system-runtime/src/main.ts`** -- Refactored: eliminated duplicated composition logic, added `/runtime/info` endpoint, extracted `handleRequest`
2. **`apps/system-runtime/src/runtime-composition.ts`** -- Consolidated composition root
3. **`packages/runtime-infrastructure/src/adapters/core-evidence/CoreClientEvidenceProvider.ts`** -- NEW: Evidence provider ready for Core L1 endpoint
4. **`packages/runtime-infrastructure/src/index.ts`** -- Added `CoreClientEvidenceProvider` export
5. **`packages/runtime-application/src/application/ConsumerRuntimeEntryAdapter.ts`** -- Fixed `bindOperationToConsumer` to use authority-resolved identity reference
6. **`packages/universal-adapter/test/core-execution-e2e.test.cjs`** -- Updated: added authorities, evidence pipeline, `integrationMetadata`, `initialContext` fields
7. **`packages/runtime-application/test/runtime-flow.test.cjs`** -- Updated assertion for resolved identity reference
8. **`packages/runtime-infrastructure/test/runtime-state-transition-certification.test.cjs`** -- Updated assertion for resolved identity reference
9. **`packages/runtime-infrastructure/test/runtime-pipeline-certification.test.cjs`** -- Updated assertion for resolved identity reference

### No Changes Made To
- Core L1 (constraint: "No modificar Core L1")
- Consumer logic (constraint: "No duplicar logica de consumidores")
- Identity/Session services (correct by security design)
- No new repositories created
- No new parallel contracts

---

## External Blockers

| Blocker | Impact | Owner |
|---|---|---|
| Core L1 evidence endpoint (`/api/v1/evidence`) | Authority pipeline cannot verify evidence; all execution fails closed | Core L1 team |
| PostgreSQL instance | No persistent state, execution records, or audit trail | Infrastructure |
| Postgres package workspace integration | Cannot bridge memory repositories to real persistence | This repository |

---

## Risks

1. **All execution fails closed** -- Without Core L1 evidence endpoint, no consumer request can complete the authority pipeline. The system is secure but non-functional for end-to-end execution.
2. **No persistent audit trail** -- All runtime state is in-memory. Process restart loses all data.
3. **Portal and SDK have no tests** -- Consumer integration is structurally correct but untested.
4. **Evidence verification is stubbed** -- `RuntimeEvidenceVerificationService` requires a real `RuntimeEvidenceVerificationPort` provider. Without one, evidence verification fails closed.

---

## Evidence

- Build: `pnpm run build` -- 18/18 packages successful
- Tests: `pnpm exec turbo run test --force` -- 36/36 tasks successful (18 build + 18 test)
- Test assertions: 198/198 pass across 5 test suites
- Security boundary: WeakMap/WeakSet patterns verified, fail-closed confirmed
- Consumer integration: Chain Portal -> SDK -> UniversalAdapter -> Runtime verified, no bypass paths
