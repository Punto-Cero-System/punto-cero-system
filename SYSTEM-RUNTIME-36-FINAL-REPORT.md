# SYSTEM-RUNTIME-36 — Independent signed consumer execution proof

**Technical candidate: PASS (isolated federation). Production: NO-GO.**

## Pinned implementation evidence

- Runtime: `bcec95e33f78c5e27688be2572cd1daf6dec6cb1` — [Runtime CI](https://github.com/Punto-Cero-System/punto-cero-system/actions/runs/52668369513), success.
- Core: `5486f66af1c2cdf66e4275926c0ca3d4145ae504` — [Core CI](https://github.com/Punto-Cero-System/punto-cero-system-core/actions/runs/52668734361), [Canonical PostgreSQL](https://github.com/Punto-Cero-System/punto-cero-system-core/actions/runs/52668734270), [Federation](https://github.com/Punto-Cero-System/punto-cero-system-core/actions/runs/52668734272), success.
- Actual One signer: `53c7ea0e10e906cbdb89169100fc16183e23af73` (unchanged).

## Implementation

Runtime migration 0003 adds SHA-256 binding of original body, Authorization header and signature to the append-only nonce registry. Historical unbound receipts cannot authorize the new Core route. Request-local context binds the exact original envelope to the session, consumer, principal, capability and wire operation; the HTTP client uses a pinned mTLS connection and does not fall back to the legacy route.

The proof-enabled Core listener rejects legacy execution. The new private endpoint independently verifies the original Ed25519 signature against the active approved registry, receipt digests, request, scope and time window; matches the operation to trusted Core policy and checks its license; atomically spends the proof in a separate append-only ledger before governed execution. No original request or raw bearer is stored in the proof ledgers. A spent proof is not retried even if subsequent execution fails. Deployment needs an explicitly authorized shared ledger with least-privilege access and managed migrations; no real production permissions or credentials were introduced.

## Isolated federation evidence

- Real One HTTPS diagnostic: 3 valid proofs; no public Runtime admission. Replay, tampering, substituted session, missing proof and revoked credential denied.
- 2 additional original One envelopes, independently verified by Core over mTLS after the actual Runtime verifier and persisted receipt.
- A forged receipt written under the test Runtime role with matching body, authorization and signature digests but without a valid One signature: rejected by Core.
- No persisted Runtime claim, legacy route without proof, modified body, swapped same-principal session, repeat submission, and repeat after restart: rejected.
- Exactly 2 Core proof uses linked to 2 execution traces and 14 durable evidence records; recovered following restart. Session revocation and evidence isolation verified.
- Runtime CI, Core CI, canonical identity PostgreSQL and the latest federation run: successful.

## Boundaries

The federated positive execution intentionally invokes the actual Runtime proof/session components and Core HTTP client from a controlled harness with synthetic isolation policy; it does **not** bypass or declare the public Runtime admission gate ready. The separate actual HTTPS diagnostic still returns 503 with zero admission. This is not a production acceptance, tenant onboarding, governed application deployment, real commercial operation, or evidence of customer traffic. One's CI issuer required forced shutdown; graceful shutdown remains unverified. No main branch change, deployment or production authority activation.

## Next work

Connect the remaining official admission and governance providers for a fully governed staging entrypoint; validate a single real vertical operation from ingress through admission, proof and Core, and preserve all fail-closed gates. Validate deployment-grade ledger ownership, permissions, TLS, key custody, revocation and recovery, and issuer graceful shutdown before considering production release.
