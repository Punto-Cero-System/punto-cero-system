# SYSTEM-RUNTIME-32 — Authenticated execution and evidence transport

## Scope

Development branch only. Runtime HTTP execution retains production readiness,
consumer trust, admission, policy and single-use admission requirements.

- Runtime verifies the One session through the canonical identity resolver before
  dispatch of a non-test HTTP request. The verified canonical principal must equal
  the integration principal. The request ID must match the HTTP header.
- An asynchronous request-local binding exists only during dispatch. The outbound
  execution must match the bound principal, consumer reference and request ID.
  It cannot execute if this binding is absent. A consumer reference is not proof
  of consumer trust.
- The Core HTTP client forwards the bearer only for the exact official execution
  path over certificate-verified mTLS. It does not place it in payload, global
  configuration, persistence or liveness requests.
- Evidence verification uses the same bearer and request ID on the pinned
  governed Core bridge. Missing credentials, duplicate evidence, foreign
  references and altered/unavailable evidence fail closed. No unbound fallback.

## Verification

A Runtime CI regression creates an isolated mTLS server with synthetic
session verification and evidence records. It tests concurrent execution,
seven evidence reads per operation, request binding, missing credentials,
insecure transport, cross-session reads, tampering, duplicate evidence and
revocation. This is a transport regression, not a production trust provider
or cross-repository PostgreSQL certification.

## Remaining boundaries

Core persistent evidence scope and federation were verified independently
at Core 8eaa8ea29b5cf7235a02464bc6a551aaf64107af. A unified real One,
Core PostgreSQL and Runtime execution/evidence test remains outstanding.
The consumer trust authority has no approved productive issuer/credential
binding; a request-supplied credential reference is not authentication.
Production remains NO-GO. No credentials, authority approvals, production
deployment or main-branch updates are introduced by this change.
