# Runtime Foundation Migration

Packages removed in RC1 and their replacements in the Runtime Foundation stack.

## Migrations

| Removed Package | Replacement | Scope |
|-----------------|-------------|-------|
| `execution-orchestration` | `runtime-application` | Request dispatch, execution coordination, admission |
| `governance-runtime` | `runtime-services` | Authorization, audit, governance via runtime service contracts |
| `policy-runtime` | `runtime-services` | Policy evaluation delegated to runtime authorization service |
| `system-capability-registry` | `runtime-contracts` | Capability resolution defined as runtime contract type |

## Rationale

The removed packages were standalone TypeScript files from an earlier design phase.
They were never workspace members (no `package.json`), had zero imports from other packages,
and were not part of the build or dependency graph.

The Runtime Foundation stack (`runtime-contracts`, `runtime-services`, `runtime-application`,
`runtime-infrastructure`, `runtime-bridge`) replaces them with a tested, buildable architecture
that follows the approved chain:

```
Core L1 → CoreClient → RuntimeApplication → UniversalAdapter → SDK → Consumers
```

## Verification

- Zero references to removed packages in source code
- Build: 18/18 PASS
- Tests: 40/40 PASS
