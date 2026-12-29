# SYSTEM-RUNTIME-01

Use the existing Render web service only after deployment approval. Verify the
repository is Punto-Cero-System/punto-cero-system and select the reviewed L2
revision explicitly. The sync branch targets a different HTTP application.
Disable automatic deploys. Use a clean checkout at repository root, Node 24
and pnpm 11.3.0 with dev dependencies available during build.

```sh
set -eu
pnpm --filter punto-cero-system-runtime... install --frozen-lockfile
pnpm --filter punto-cero-system-runtime... run build
node apps/system-runtime/dist/artifact.js
```

Retain the printed revision and sha256 alongside the Render deploy ID. Start
with RUNTIME_HOST=0.0.0.0, platform PORT and no RUNTIME_PORT override.

```sh
node apps/system-runtime/dist/main.js
```

Use /health/live for process diagnostics. Compare GET /runtime/info artifact
against both build values and the approved revision in Render. Reject absent
or inconsistent metadata. The digest covers compiled workspace JS, package
manifests and pnpm-lock.yaml. It does not attest the base image or external
dependencies. Rebuild from clean output after changes. Unstamped local builds
omit artifact. Never include credentials, caller references or payloads in logs.

## CLOUD-14 acceptance

Require approved HTTPS origins, validated certificates and production Core
settings from ENV.md, with insecure loopback disabled. Provision PostgreSQL
through one configuration mode and verify actual writes and recovery using
the existing persistence contracts. Configuration alone proves no connection.

Record UTC, deployment ID, revision, digest, HTTP status and sanitized
correlation IDs. Require live 200 ok, info 200 with matching artifact and
production environment, ready 200 healthy with every gate true. A degraded
response must return 503. Stop before a positive execution if
any check fails. The current composition cannot clear this gate.

With authorized test data, verify malformed execute returns 400, invalid
trust returns 401 with no Core dispatch, and an approved core-execution
returns 200 ok with correlated Core evidence and durable records. A 503
indicates an unavailable dependency. Run the approved Infrastructure
CLOUD-14 checks at fbf3595888fd45c8f987c947337144e291895fb2 against the
same origin. These are System prerequisites, not a substitute for that suite.

## SYSTEM-RUNTIME-02

Keep the existing service out of traffic. A degraded L2 now returns 503 even
when Core liveness succeeds. Use /health/ready for traffic admission and
/health/live only for diagnostics. Set CORE_HTTP_ENVIRONMENT=production,
CORE_HTTP_ALLOW_INSECURE_LOOPBACK=false, CORE_HTTP_ENDPOINT (approved HTTPS
origin), CORE_HTTP_VERSION, CORE_TLS_CA_FILE and CORE_TLS_SERVER_NAME. Mount
the paired client certificate and key per ENV.md. Confirm RENDER_GIT_COMMIT
is injected at build and runtime. Require the artifact manifest.

Use the approved PostgreSQL role and schema only. Use either RUNTIME_DATABASE_URL
(with user, host, database and no query string or fragment) or the separate
RUNTIME_DATABASE_* fields from ENV.md. TCP requires verified TLS. Supply
the CA through the Node trust store. Keep credentials in the managed secret
store. Never run the draft schema automatically. Check SELECT and INSERT on
the four runtime tables and UPDATE on runtime_executions. Readiness performs
a transaction with rollback covering execution, transition, audit, unavailable
evidence reference and readback. It grants no business authority. The probe
does not prove restore, replication, RPO or RTO. Restrict probe traffic.

For an isolated database with the reviewed schema already present, set the
individual fields, a local Unix socket path for RUNTIME_DATABASE_HOST and
CORE_HTTP_ENVIRONMENT=test. Leave CORE_HTTP_ENDPOINT unset. Run
`node --test apps/system-runtime/test/postgres.integration.cjs` from root.
This opt-in test commits a history record. Never target a shared database.

### Outstanding authority dependencies

Core a8792d78a904d63ebd70fd9531554d59a6551682 exposes /api/v1/ejecutar
but reports governed_bootstrap_not_implemented. Its private bridge requires
an authenticated transport and injected service verifier. An identifier at
/internal/v1/evidence/get does not establish authorized per-operation evidence.
Do not substitute it for the missing /api/v1/evidence implementation.
No authenticated provider certifies all seven non-database gates. They
remain false until verified providers and probes exist. Local registry
entries, test credentials and caller context cannot close them.

Cross-check Punto-Cero-System/punto-cero-platform-infrastructure at
fbf3595888fd45c8f987c947337144e291895fb2, docs/reports/CLOUD-14-OPERATIONAL-COMMERCIAL-READINESS.md.
Record PASS, FAIL or NOT-VERIFIED with UTC, owner, origin and immutable
reference for the same environment and release. Require P13.7 authorities
and session binding, P13.8 approved secrets, TLS/mTLS, OIDC/JWKS, alert
delivery, restore and rollback. P14 needs effective registration and
catalogs for One, Legal, Medical, Business and System AI plus independent
two-tenant evidence. Block remote execution until these prerequisites for
the authorized scope are satisfied.
