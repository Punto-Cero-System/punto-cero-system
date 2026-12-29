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
200 only confirms adapter composition. Stop before a positive execution if
any check fails. The current composition cannot clear this gate.

With authorized test data, verify malformed execute returns 400, invalid
trust returns 401 with no Core dispatch, and an approved core-execution
returns 200 ok with correlated Core evidence and durable records. A 503
indicates an unavailable dependency. Run the approved Infrastructure
CLOUD-14 checks at fbf3595888fd45c8f987c947337144e291895fb2 against the
same origin. These are System prerequisites, not a substitute for that suite.
